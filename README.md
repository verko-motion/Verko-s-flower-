# The language of love (love-words-flower)

A peony-rose made only of sentences meaning "I love you", each in its own script. No flower mesh exists: every petal, leaf, sepal, the stem and the spiral centre are instanced text quads laid along invisible parametric guides.

    npm install
    npm run dev            # development
    npm run build:single   # one self-contained HTML file in dist-single/

- `R` replays the 30-second growth.
- `?seek=<seconds>&pause` jumps to and freezes a moment. `?view=<radius>,<az>,<el>,<ty>` locks the camera.
- Add languages in `src/utils/languageData.json` (`lang`, `text`, `font` script key, optional `rtl`).
- Optional bundled fonts: unpack `@fontsource/noto-*` packages, then `npm run fonts -- path/to/@fontsource` (needs `pip install fonttools brotli`). Without them the browser's system fonts are used.
