#!/usr/bin/env python3
"""Subset @fontsource woff2 files to the glyphs used in languageData.json.
Usage: python3 tools/build_fonts.py [path/to/unpacked/@fontsource]   (needs: pip install fonttools brotli)"""
import json, sys, pathlib
from fontTools.ttLib import TTFont
from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "tools" / "fontsource"
OUT = ROOT / "src" / "fonts"; OUT.mkdir(exist_ok=True)
TOKEN = {"latin": "noto-sans-latin", "greek": "noto-sans-greek", "cyrillic": "noto-sans-cyrillic", "devanagari": "noto-sans-devanagari",
  "bengali": "noto-sans-bengali", "jp": "noto-sans-jp", "kr": "noto-sans-kr", "sc": "noto-sans-sc", "tc": "noto-sans-tc",
  "arabic": "noto-sans-arabic", "urdu": "noto-nastaliq-urdu", "hebrew": "noto-sans-hebrew", "thai": "noto-sans-thai", "tamil": "noto-sans-tamil",
  "telugu": "noto-sans-telugu", "gujarati": "noto-sans-gujarati", "kannada": "noto-sans-kannada", "malayalam": "noto-sans-malayalam",
  "gurmukhi": "noto-sans-gurmukhi", "khmer": "noto-sans-khmer", "armenian": "noto-sans-armenian", "georgian": "noto-sans-georgian",
  "lao": "noto-sans-lao", "myanmar": "noto-sans-myanmar", "sinhala": "noto-sans-sinhala", "ethiopic": "noto-sans-ethiopic"}
cps = {}
for d in json.load(open(ROOT / "src/utils/languageData.json", encoding="utf-8")):
    cps.setdefault(d["font"], set()).update(ord(c) for c in d["text"])
manifest = []
for key, chars in cps.items():
    for w in ("600", "500", "700", "400"):
        files = sorted(SRC.rglob(f"{TOKEN.get(key, key)}*-{w}-normal.woff2"))
        if not files: continue
        for i, f in enumerate(files[:3]):
            opts = subset.Options(); opts.flavor = "woff2"; opts.layout_features = ["*"]; opts.name_IDs = ["*"]
            font = subset.load_font(str(f), opts); s = subset.Subsetter(opts); s.populate(unicodes=chars); s.subset(font)
            name = f"lw-{key}-{i}.woff2"; subset.save_font(font, str(OUT / name), opts)
            manifest.append({"key": key, "family": f"LW {key} {i}", "file": name})
        break
json.dump(manifest, open(OUT / "manifest.json", "w"), indent=1)
print(f"wrote {len(manifest)} fonts")
