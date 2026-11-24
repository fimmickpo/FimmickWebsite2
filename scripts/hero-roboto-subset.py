#!/usr/bin/env python3
"""Rebuild the Hero Roboto variable WOFF2 from the committed TTF.

The subset is every codepoint painted by the three locale heroes, including
dynamic script lines, that already exists in the Roboto cmap, plus the GSUB
and GPOS glyphs those characters need. Codepoints the original Roboto does
not cover, including U+2193, stay out of the file.

Pins, installed beside the repo rather than through package.json:
  fonttools==4.60.2
  brotli==1.1.0
  uharfbuzz==0.50.2

  python3 -m pip install --user fonttools==4.60.2 brotli==1.1.0 uharfbuzz==0.50.2
  python3 scripts/hero-roboto-subset.py
"""
from __future__ import annotations

import hashlib
import io
import json
import re
import sys
from pathlib import Path

import brotli
import fontTools
import uharfbuzz as hb
from fontTools.pens.recordingPen import RecordingPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

PINS = {"fonttools": "4.60.2", "brotli": "1.1.0", "uharfbuzz": "0.50.2"}
ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets-src/fonts/Roboto-VariableFont_wdth,wght.ttf"
OUT = ROOT / "public/assets/hero/Roboto-VariableFont_wdth,wght.woff2"
PROOF = ROOT / "scripts/hero-roboto-subset-proof.json"
OFL = ROOT / "app/fonts/OFL-Roboto.txt"
JS_LITERALS = [
    "Pause animation",
    "Play animation",
    "Data, requests, deadlines,",
    "everywhere.",
    "AI prepares the work.",
    "Your people decide.",
    "暫停動畫",
    "播放動畫",
    "資料、需求、限期，",
    "散落各處。",
    "AI 負責準備。",
    "決定權在您的團隊。",
]
# Eight distinct samples. The default instance is wght 400 / wdth 100, so an
# empty location is not another point. These samples do not cover the
# continuous design space between them.
LOCATIONS = [
    {"wght": 100, "wdth": 100},
    {"wght": 400, "wdth": 100},
    {"wght": 700, "wdth": 100},
    {"wght": 900, "wdth": 100},
    {"wght": 100, "wdth": 75},
    {"wght": 400, "wdth": 75},
    {"wght": 700, "wdth": 75},
    {"wght": 900, "wdth": 75},
]
VARIATION_TABLES = ("fvar", "avar", "gvar", "HVAR", "MVAR", "STAT", "GPOS", "GSUB", "GDEF")


def fail(message: str) -> None:
    print(message, file=sys.stderr)
    raise SystemExit(2)


def check_pins() -> None:
    found = {
        "fonttools": fontTools.__version__,
        "brotli": brotli.__version__,
        "uharfbuzz": hb.__version__,
    }
    if found != PINS:
        fail(f"pin mismatch: found {found}, required {PINS}")


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def hero_strings() -> dict[str, list[str]]:
    home = json.loads((ROOT / "content/v52/pages/home.json").read_text())
    js = (ROOT / "public/hero-c2.js").read_text()
    for literal in JS_LITERALS:
        if literal not in js:
            fail(f"hero-c2.js no longer contains {literal!r}")

    def find_hero(nodes):
        for node in nodes:
            if isinstance(node, dict):
                if node.get("cls") == "hero c2-hero":
                    return node
                found = find_hero(node.get("c", []))
                if found:
                    return found
        return None

    def texts(node):
        out = []
        for child in node.get("c", []):
            if isinstance(child, str):
                if child.strip():
                    out.append(child)
            elif isinstance(child, dict):
                out += texts(child)
        return out

    def hero(locale: str) -> list[str]:
        # The hero's text nodes, in order, from the typed home page (R9: content/v52/pages/home.json).
        node = find_hero(home["home"][locale])
        if not node:
            fail(f"hero section missing ({locale})")
        return texts(node)

    pages = {locale: hero(locale) for locale in ("en", "zh-hant", "zh-hans")}
    dynamic = {
        "en": [
            "Play animation",
            "Pause animation",
            "Data, requests, deadlines, everywhere.",
            "Data, requests, deadlines,\neverywhere.",
            "AI prepares the work.",
            "Your people decide.",
        ],
        "zh-hant": [
            "播放動畫",
            "暫停動畫",
            "資料、需求、限期，散落各處。",
            "資料、需求、限期，\n散落各處。",
            "AI 負責準備。",
            "決定權在您的團隊。",
        ],
        "zh-hans": [
            "Play animation",
            "Pause animation",
            "Data, requests, deadlines, everywhere.",
            "Data, requests, deadlines,\neverywhere.",
            "AI prepares the work.",
            "Your people decide.",
        ],
    }
    out = {}
    for locale, nodes in pages.items():
        out[locale] = nodes + dynamic[locale]
    return out


def unicode_cmap(font: TTFont) -> dict[int, str]:
    cmap: dict[int, str] = {}
    for table in font["cmap"].tables:
        if table.isUnicode():
            cmap.update(table.cmap)
    return cmap


def axes(font: TTFont) -> list[list[float | str]]:
    return [[a.axisTag, a.minValue, a.defaultValue, a.maxValue] for a in font["fvar"].axes]


def metric_row(font: TTFont) -> dict:
    head, hhea, os2 = font["head"], font["hhea"], font["OS/2"]
    return {
        "unitsPerEm": head.unitsPerEm,
        "ascent": hhea.ascent,
        "descent": hhea.descent,
        "lineGap": hhea.lineGap,
        "sTypoAscender": os2.sTypoAscender,
        "sTypoDescender": os2.sTypoDescender,
        "sTypoLineGap": os2.sTypoLineGap,
        "usWinAscent": os2.usWinAscent,
        "usWinDescent": os2.usWinDescent,
        "xMin": head.xMin,
        "yMin": head.yMin,
        "xMax": head.xMax,
        "yMax": head.yMax,
    }


def name_text(font: TTFont, name_id: int) -> str | None:
    for rec in font["name"].names:
        if rec.nameID == name_id:
            try:
                return rec.toUnicode()
            except Exception:
                continue
    return None


def build(direct: list[int]) -> TTFont:
    source = TTFont(SRC)
    options = Options()
    options.layout_features = ["*"]
    options.layout_scripts = ["*"]
    options.layout_closure = True
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.name_legacy = True
    options.notdef_glyph = True
    options.notdef_outline = True
    options.hinting = True
    options.glyph_names = True
    options.legacy_cmap = True
    options.symbol_cmap = True
    options.recommended_glyphs = False
    options.recalc_bounds = False
    options.recalc_timestamp = False
    subsetter = Subsetter(options=options)
    subsetter.populate(unicodes=direct)
    subset = TTFont(SRC)
    subsetter.subset(subset)
    subset.recalcBBoxes = False
    subset.recalcTimestamp = False
    for attr in ("xMin", "yMin", "xMax", "yMax", "created", "modified"):
        setattr(subset["head"], attr, getattr(source["head"], attr))
    have = {(rec.nameID, rec.platformID, rec.platEncID, rec.langID) for rec in subset["name"].names}
    for rec in source["name"].names:
        key = (rec.nameID, rec.platformID, rec.platEncID, rec.langID)
        if key not in have:
            try:
                text = rec.toUnicode()
            except Exception:
                continue
            subset["name"].setName(text, rec.nameID, rec.platformID, rec.platEncID, rec.langID)
    # Options.flavor only affects the pyftsubset command line. TTFont.save() writes whatever the
    # font's own flavor is, so without this the file was plain TrueType under a .woff2 name.
    subset.flavor = "woff2"
    subset.save(OUT)
    if OUT.read_bytes()[:4] != b"wOF2":
        fail(f"{OUT.name} is not WOFF2 after saving")
    return TTFont(OUT)


def sfnt_bytes(font: TTFont) -> bytes:
    """The uncompressed font. HarfBuzz reads sfnt data, not WOFF2."""
    flavor = font.flavor
    font.flavor = None
    buf = io.BytesIO()
    font.save(buf)
    font.flavor = flavor
    return buf.getvalue()


def outlines(font: TTFont, location: dict, codepoints: list[int]) -> dict[int, tuple]:
    inst = instantiateVariableFont(font, location, inplace=False)
    glyphs = inst.getGlyphSet()
    cmap = unicode_cmap(inst)
    drawn = {}
    for cp in codepoints:
        pen = RecordingPen()
        glyph = glyphs[cmap[cp]]
        glyph.draw(pen)
        drawn[cp] = (glyph.width, pen.value)
    return drawn


def shape(data: bytes, font: TTFont, text: str, location: dict) -> list[tuple]:
    face = hb.Face(data)
    hb_font = hb.Font(face)
    if location:
        hb_font.set_variations(location)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hb_font, buf)
    order = font.getGlyphOrder()
    return [
        (order[info.codepoint], pos.x_advance, pos.y_advance, pos.x_offset, pos.y_offset)
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions)
    ]


def main() -> None:
    check_pins()
    strings = hero_strings()
    source = TTFont(SRC)
    source_cmap = unicode_cmap(source)
    hero_cps = sorted({ord(ch) for lines in strings.values() for text in lines for ch in text})
    direct = sorted(cp for cp in hero_cps if cp in source_cmap)
    fallback = sorted(cp for cp in hero_cps if cp not in source_cmap)
    if 0x2193 not in fallback:
        fail("U+2193 is no longer an original Roboto fallback; refusing to change that coverage")
    subset = build(direct)
    subset_cmap = unicode_cmap(subset)
    direct_after = sorted(cp for cp in hero_cps if cp in subset_cmap)
    fallback_after = sorted(cp for cp in hero_cps if cp not in subset_cmap)
    stolen = sorted(set(subset_cmap) & set(fallback))
    if direct != direct_after or fallback != fallback_after or stolen:
        fail(f"coverage changed direct={direct==direct_after} fallback={fallback==fallback_after} stolen={stolen}")
    if axes(source) != axes(subset):
        fail(f"axes changed {axes(source)} -> {axes(subset)}")
    source_metrics = metric_row(source)
    subset_metrics = metric_row(subset)
    if source_metrics != subset_metrics:
        fail(f"metrics changed\n{source_metrics}\n{subset_metrics}")
    if name_text(source, 13) != name_text(subset, 13):
        fail("OFL name ID 13 changed")
    source_tables = [name for name in VARIATION_TABLES if name in source]
    subset_tables = [name for name in VARIATION_TABLES if name in subset]
    if source_tables != subset_tables:
        fail(f"variation or layout tables changed {source_tables} -> {subset_tables}")
    outline_bad = []
    for location in LOCATIONS:
        before = outlines(source, location, direct)
        after = outlines(subset, location, direct)
        for cp, row in before.items():
            if row != after[cp]:
                outline_bad.append(f"{location} U+{cp:04X}")
                if len(outline_bad) >= 8:
                    break
        if len(outline_bad) >= 8:
            break
    if outline_bad:
        fail("outline or advance mismatch: " + ", ".join(outline_bad))
    shape_bad = []
    source_bytes = SRC.read_bytes()
    subset_bytes = sfnt_bytes(subset)
    for location in LOCATIONS:
        for locale, lines in strings.items():
            for text in lines:
                if shape(source_bytes, source, text, location) != shape(subset_bytes, subset, text, location):
                    shape_bad.append(f"{locale} {location} {text!r}")
                    if len(shape_bad) >= 8:
                        break
            if len(shape_bad) >= 8:
                break
        if len(shape_bad) >= 8:
            break
    if shape_bad:
        fail("shaping mismatch: " + " | ".join(shape_bad))
    proof = {
        "pins": PINS,
        "source": str(SRC.relative_to(ROOT)),
        "output": str(OUT.relative_to(ROOT)),
        "sourceSha256": sha256(SRC),
        "outputSha256": sha256(OUT),
        "outputBytes": OUT.stat().st_size,
        "outputFormat": "WOFF2" if OUT.read_bytes()[:4] == b"wOF2" else "not WOFF2",
        "oflNoticeSha256": sha256(OFL),
        "oflNameId13": name_text(subset, 13),
        "axes": axes(subset),
        "metrics": subset_metrics,
        "heroCodepoints": [f"U+{cp:04X}" for cp in hero_cps],
        "directRoboto": [f"U+{cp:04X}" for cp in direct],
        "fallback": [f"U+{cp:04X}" for cp in fallback],
        "directAfter": [f"U+{cp:04X}" for cp in direct_after],
        "fallbackAfter": [f"U+{cp:04X}" for cp in fallback_after],
        "sourceGlyphs": len(source.getGlyphOrder()),
        "subsetGlyphs": len(subset.getGlyphOrder()),
        "subsetCmap": len(subset_cmap),
        "outlineMismatches": 0,
        "shapeMismatches": 0,
        "sampledLocations": LOCATIONS,
        "sampledLocationCount": len(LOCATIONS),
        "variationTables": subset_tables,
        "coverageLimit": (
            "Outlines and HarfBuzz glyph names, advances, and offsets were compared "
            "only at these eight design-space samples: wght 100, 400, 700, and 900 "
            "at wdth 75 and at wdth 100. The default instance is wght 400 / wdth 100 "
            "and is included once. This does not prove every intermediate coordinate. "
            "GPOS and GSUB evidence is the shaping of the collected hero strings at "
            "those samples, not an inventory of every kerning pair. The variation and "
            "layout tables listed in variationTables are present in both the source "
            "and the subset. Their presence is not a continuous-interpolation proof. "
            "The source has no MVAR table."
        ),
    }
    PROOF.write_text(json.dumps(proof, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {OUT.relative_to(ROOT)} {proof['outputBytes']} bytes {proof['outputSha256']}")
    print(f"direct {len(direct)} fallback {len(fallback)} glyphs {proof['subsetGlyphs']}")


if __name__ == "__main__":
    main()
