#!/usr/bin/env python3
"""Extract the approved v5.3 Mode A homepage prototypes into public preview assets.

The upload HTML files stay read-only. This script writes scoped CSS, body markup,
and boot JS for /zh-hant and /en. Prototype review chrome is omitted.
"""
from __future__ import annotations

import base64
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
UPLOADS = Path("/home/ubuntu/.cursor/projects/agent-repos-FimmickWebsite2/uploads")
SOURCES = {
    "zh-hant": {
        "path": UPLOADS / "fimmick-website2-v5-3-mode-a-prototype_26bc.html",
        "sha256": "63c5fb45db04ece898210352aaf01e6ba11d79cdaf1a7e734bb7105224ada25b",
        "bytes": 291202,
    },
    "en": {
        "path": UPLOADS / "fimmick-website2-v5-3-en-mode-a-prototype_30a3.html",
        "sha256": "7bf6db359a4f51d17c7aac2f6d768087de6ded67f49ce7c36cd4db04083e912b",
        "bytes": 293908,
    },
}

OUT_PUBLIC = ROOT / "public" / "v53"
OUT_CONTENT = ROOT / "content" / "v53"

SKIP_MOBILE_SIM = (
    "body.mobile-sim {",
    "body.mobile-sim #viewport-shell",
)


def verify(locale: str) -> str:
    spec = SOURCES[locale]
    data = spec["path"].read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if digest != spec["sha256"] or len(data) != spec["bytes"]:
        raise SystemExit(f"{locale} prototype hash/size mismatch: {digest} {len(data)}")
    return data.decode("utf-8")


def extract_logo(html: str) -> bytes:
    match = re.search(r'src="data:image/png;base64,([^"]+)"', html)
    if not match:
        raise SystemExit("logo data URI missing")
    return base64.b64decode(match.group(1))


def split_html(html: str) -> tuple[str, str, str]:
    css = html[html.find("<style>") + 7 : html.find("</style>")]
    script_at = html.find("<script>")
    body = html[html.find("<body>") + 6 : script_at]
    script = html[script_at + 8 : html.rfind("</script>")]
    return css, body, script


def strip_review_chrome(body: str) -> str:
    body = re.sub(r"<!-- DISCREET COLLAPSIBLE BOTTOM-RIGHT PROTOTYPE CONTROL PILL -->\s*", "", body)
    body = re.sub(r'<aside class="proto-dock[\s\S]*?</aside>\s*', "", body)
    body = re.sub(
        r'<span>FIMMICK /(?:zh-hant|en) Interactive Prototype[\s\S]*?</span>',
        "",
        body,
    )
    body = re.sub(
        r'src="data:image/png;base64,[^"]+"',
        'src="/v53/fimmick-wordmark.png"',
        body,
    )
    body = body.replace(
        "AI 負責準備，決定權在您的團隊。",
        'AI 負責準備，決定權在您的<span class="keep-together">團隊</span>。',
    )
    return body.strip() + "\n"


def transform_js(script: str) -> str:
    script = script.strip()
    # Prototype boots on DOMContentLoaded. The preview injects this file after paint, so run immediately.
    script = script.replace(
        'window.addEventListener("DOMContentLoaded", function () {',
        "(function () {",
    )
    script = re.sub(r"\}\)\(\);\s*\}\);", "})();\n})();", script)
    # Drop the prototype dock / simulator wiring; keep reduced-motion from the OS.
    script = re.sub(
        r"/\* =+\n     1\. COLLAPSIBLE BOTTOM-RIGHT PROTOTYPE DOCK \+ FPS METER\n     =+ \*/[\s\S]*?/\* =+\n     2\. CURSOR SPOTLIGHT",
        "/* Prototype review dock omitted on the public preview. */\n  function tickFps() {}\n  if (state.reducedMotion) {\n    document.body.classList.add(\"reduced-motion\");\n    var v53root = document.querySelector(\".v53-home\");\n    if (v53root) v53root.classList.add(\"reduced-motion\");\n  }\n\n  /* =========================================================\n     2. CURSOR SPOTLIGHT",
        script,
        count=1,
    )
    script = script.replace(
        'document.body.classList.contains("mobile-sim")',
        "false",
    )
    return (
        "(function () {\n"
        '  if (window.__FIMMICK_V53_HOME__) return;\n'
        "  window.__FIMMICK_V53_HOME__ = true;\n"
        + script
        + "\n})();\n"
    )


def strip_comments(css: str) -> str:
    return re.sub(r"/\*[\s\S]*?\*/", "", css)


def skip_ws(css: str, i: int) -> int:
    n = len(css)
    while i < n and css[i].isspace():
        i += 1
    return i


def read_block(css: str, i: int) -> tuple[str, int]:
    assert css[i] == "{"
    depth = 0
    start = i
    n = len(css)
    while i < n:
        ch = css[i]
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return css[start : i + 1], i + 1
        i += 1
    raise SystemExit("unbalanced CSS block")


def split_selectors(selector: str) -> list[str]:
    parts: list[str] = []
    buf: list[str] = []
    depth = 0
    for ch in selector:
        if ch in ("(", "["):
            depth += 1
        elif ch in (")", "]"):
            depth -= 1
        if ch == "," and depth == 0:
            parts.append("".join(buf).strip())
            buf = []
        else:
            buf.append(ch)
    if buf:
        parts.append("".join(buf).strip())
    return [p for p in parts if p]


def prefix_selector(selector: str) -> str:
    prefixed = []
    for sel in split_selectors(selector):
        if sel in {":root", "html", "body"}:
            prefixed.append(".v53-home")
            prefixed.append("html:has(.v53-home)")
            prefixed.append("body:has(.v53-home)")
            continue
        if sel.startswith("html"):
            prefixed.append("html:has(.v53-home)" + sel[4:])
            continue
        if sel.startswith("body"):
            rest = sel[4:]
            prefixed.append(".v53-home" + rest)
            prefixed.append("body:has(.v53-home)" + rest)
            continue
        if sel == "*":
            prefixed.append(".v53-home, .v53-home *")
            continue
        if sel == "*::before":
            prefixed.append(".v53-home *::before")
            continue
        if sel == "*::after":
            prefixed.append(".v53-home *::after")
            continue
        prefixed.append(".v53-home " + sel)
    # unique, stable
    seen = []
    for item in prefixed:
        if item not in seen:
            seen.append(item)
    return ", ".join(seen)


def prefix_css(css: str) -> str:
    css = strip_comments(css)
    out: list[str] = []
    i = 0
    n = len(css)

    def parse_rules(src: str) -> str:
        chunks: list[str] = []
        j = 0
        m = len(src)
        while j < m:
            j = skip_ws(src, j)
            if j >= m:
                break
            if src.startswith("@", j):
                k = j
                while k < m and src[k] not in "{;":
                    k += 1
                at_head = src[j:k].strip()
                if k < m and src[k] == ";":
                    chunks.append(at_head + ";")
                    j = k + 1
                    continue
                block, j = read_block(src, k)
                inner = block[1:-1]
                if at_head.startswith("@keyframes") or at_head.startswith("@-webkit-keyframes"):
                    chunks.append(at_head + block)
                elif at_head.startswith("@media") or at_head.startswith("@supports"):
                    chunks.append(at_head + "{" + parse_rules(inner) + "}")
                else:
                    chunks.append(at_head + block)
                continue
            k = j
            while k < m and src[k] != "{":
                k += 1
            if k >= m:
                break
            selector = src[j:k].strip()
            block, j = read_block(src, k)
            if not selector:
                continue
            chunks.append(prefix_selector(selector) + block)
        return "\n".join(chunks)

    return parse_rules(css)


def mobile_sim_as_media(css: str) -> str:
    """Turn prototype 375px simulator rules into real narrow-viewport rules."""
    rules: list[str] = []
    for match in re.finditer(r"(body\.mobile-sim[^{]*)\{([^}]*)\}", css):
        selector = match.group(1).strip()
        body = match.group(2).strip()
        raw = match.group(0)
        if any(raw.startswith(skip) or selector.startswith(skip.rstrip(" {")) for skip in SKIP_MOBILE_SIM):
            if selector == "body.mobile-sim" or "#viewport-shell" in selector:
                continue
        mapped = selector.replace("body.mobile-sim", ".v53-home")
        # Keep original source order by appending after the main sheet.
        rules.append(f"{mapped}{{{body}}}")
    if not rules:
        return ""
    return "\n@media (max-width: 640px) {\n" + "\n".join(rules) + "\n}\n"


def extra_css() -> str:
    return """
html:has(.v53-home), body:has(.v53-home) {
  background: #FFFFFF;
  color: #111111;
}
.v53-home {
  min-height: 100vh;
  background: #FFFFFF;
  color: #111111;
  font-family: "Noto Sans TC", "Noto Sans CJK TC", "PingFang TC", "Microsoft JhengHei", var(--font-roboto), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
.v53-home .keep-together {
  white-space: nowrap;
}
.v53-home .hero-sub {
  word-break: keep-all;
  overflow-wrap: normal;
}
.v53-home .finale-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
"""


def main() -> None:
    OUT_PUBLIC.mkdir(parents=True, exist_ok=True)
    OUT_CONTENT.mkdir(parents=True, exist_ok=True)
    logo = None
    for locale in ("zh-hant", "en"):
        html = verify(locale)
        css, body, script = split_html(html)
        extracted = extract_logo(html)
        if logo is None:
            logo = extracted
            (OUT_PUBLIC / "fimmick-wordmark.png").write_bytes(logo)
        elif extracted != logo:
            raise SystemExit("locale logos differ")
        scoped = prefix_css(css) + mobile_sim_as_media(css) + extra_css()
        (OUT_PUBLIC / f"home-{locale}.css").write_text(scoped, encoding="utf-8")
        (OUT_CONTENT / f"home-{locale}.html").write_text(strip_review_chrome(body), encoding="utf-8")
        (OUT_PUBLIC / f"home-{locale}.js").write_text(transform_js(script), encoding="utf-8")
        print(f"wrote {locale}: css={len(scoped)} html={(OUT_CONTENT / f'home-{locale}.html').stat().st_size} js={(OUT_PUBLIC / f'home-{locale}.js').stat().st_size}")
    from importlib.machinery import SourceFileLoader

    SourceFileLoader("apply_product_graphics", str(Path(__file__).with_name("apply-product-graphics.py"))).load_module().apply()


if __name__ == "__main__":
    main()
