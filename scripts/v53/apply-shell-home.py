#!/usr/bin/env python3
"""Wrap-ready v5.3 homepage markup and isolated CSS for the Shell preview.

Removes the duplicate prototype nav and simple finale footer, points consultation
CTAs at the real booking form, and keeps v5.3 selectors inside .v53-home except
the homepage-only light legal footer.
"""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

SHELL_CSS = """
/* BEGIN v53 shell integration */
main.v53-shell-main{padding-top:64px;background:#FFFFFF}
@media (min-width:1024px){main.v53-shell-main{padding-top:76px}}
.v53-home .grain-layer{z-index:1}
body:has(.v53-home) .v52-chrome > .site-footer{
  background-color:#F5F5F4;
  background-image:none;
  color:#111111;
  border-top:1px solid #E6E6E4;
}
body:has(.v53-home) .v52-chrome > .site-footer h2,
body:has(.v53-home) .v52-chrome > .site-footer p,
body:has(.v53-home) .v52-chrome > .site-footer .brandline,
body:has(.v53-home) .v52-chrome > .site-footer .fgroup,
body:has(.v53-home) .v52-chrome > .site-footer .copy,
body:has(.v53-home) .v52-chrome > .site-footer li a,
body:has(.v53-home) .v52-chrome > .site-footer .footer-bottom a,
body:has(.v53-home) .v52-chrome > .site-footer a{
  color:#111111;
}
body:has(.v53-home) .v52-chrome > .site-footer li a:hover,
body:has(.v53-home) .v52-chrome > .site-footer .footer-bottom a:hover,
body:has(.v53-home) .v52-chrome > .site-footer a:hover{
  color:#111111;
  text-decoration:underline;
}
body:has(.v53-home) .v52-chrome > .site-footer .footer-bottom{
  border-top:1px solid #E6E6E4;
}
/* END v53 shell integration */
"""


def isolate_css(css: str) -> str:
    css = css.replace("html:has(.v53-home)", ".v53-home").replace("body:has(.v53-home)", ".v53-home")

    def dedupe(match: re.Match[str]) -> str:
        selectors = [part.strip() for part in match.group(1).split(",") if part.strip()]
        unique: list[str] = []
        for selector in selectors:
            if selector not in unique:
                unique.append(selector)
        return ", ".join(unique) + match.group(2)

    css = re.sub(r"([^{}]+)(\{)", dedupe, css)
    css = css.replace(".v53-home .grain-layer{\n  position: fixed; inset: 0; pointer-events: none; z-index: 90;", ".v53-home .grain-layer{\n  position: fixed; inset: 0; pointer-events: none; z-index: 1;")
    css = re.sub(r"/\* BEGIN v53 shell integration \*/[\s\S]*?/\* END v53 shell integration \*/\n?", "", css)
    return css.rstrip() + "\n" + SHELL_CSS


def integrate_html(locale: str, html: str) -> str:
    html = re.sub(
        r"\n  <!-- ULTRA-CLEAN PRODUCTION TOP NAVIGATION -->\n  <header class=\"site-nav\"[\s\S]*?</header>\n",
        "\n",
        html,
        count=1,
    )
    html = html.replace('<main id="viewport-shell">', '<div id="viewport-shell">', 1)
    html = html.replace("</main>", "</div>", 1)
    html = re.sub(r"\n      <footer class=\"finale-footer\">[\s\S]*?</footer>", "", html, count=1)
    html = html.replace('href="#finale"', f'href="/{locale}/contact#book"')
    if locale == "zh-hant":
        html = html.replace(
            '<span class="mv-geo-lbl">IT × 市場排期</span>\n                  <span class="hfs-mv-bar"><span class="hfs-mv-bar-fill is-muted" style="width:54%"></span></span>\n                  <span class="mv-geo-chip">待確認</span>',
            '<span class="mv-geo-lbl">IT × 市場排期</span>\n                  <span class="hfs-mv-bar"><span class="hfs-mv-bar-fill is-muted" style="width:54%"></span></span>\n                  <span class="mv-geo-chip">排期中</span>',
        )
        html = html.replace("清楚標註來源與待確認項目", "清楚標註來源與待審項目")
    if "site-nav" in html or "finale-footer" in html or 'href="#finale"' in html:
        raise SystemExit(f"{locale} prototype chrome or #finale CTA remains")
    if locale == "zh-hant" and "待確認" in html:
        raise SystemExit("zh-hant still contains 待確認")
    if "<main" in html:
        raise SystemExit(f"{locale} nested main remains")
    return html


def integrate_js(js: str) -> str:
    js = js.replace('    document.body.classList.add("reduced-motion");\n', "")
    js = js.replace('document.querySelectorAll(".filter-btn")', 'document.querySelectorAll(".v53-home .filter-btn")')
    js = js.replace('document.querySelectorAll(".bento-card")', 'document.querySelectorAll(".v53-home .bento-card")')
    return js


def apply() -> None:
    for locale in ("zh-hant", "en"):
        html_path = ROOT / "content" / "v53" / f"home-{locale}.html"
        css_path = ROOT / "public" / "v53" / f"home-{locale}.css"
        js_path = ROOT / "public" / "v53" / f"home-{locale}.js"
        html_path.write_text(integrate_html(locale, html_path.read_text(encoding="utf-8")), encoding="utf-8")
        css_path.write_text(isolate_css(css_path.read_text(encoding="utf-8")), encoding="utf-8")
        js_path.write_text(integrate_js(js_path.read_text(encoding="utf-8")), encoding="utf-8")
        print(f"integrated shell home {locale}")


if __name__ == "__main__":
    apply()
