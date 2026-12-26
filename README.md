# Dú (读)

A graded reader for learning written Mandarin: pop-up dictionary, graded texts, flashcards with spaced repetition. Works offline after the first visit and installs as an app from the browser menu. Progress can sync between devices through a private GitHub gist (paste a GitHub key with the `gist` scope under My words).

Live: https://cyril-schroeder-ox.github.io/mandarin-reader/

## Layout

- `src/index.src.html` – the page skeleton. Each `@@include` line is replaced at build time by a file from `src/app/`: `style.css`, `body.html` and `js/NN-*.js`. The script files run in order inside one shared block scope, so later files can use anything defined earlier. `__TEXTS__`, `__SURV__` and `__UNITS__` are filled in from `src/texts.json` and `src/data/survival.txt`.
- `src/data/survival.txt` – word tiers and topic units (one `tier key: words…` line per unit; names and themes in `build.py` and `08-library.js`).
- `audio/`, `src/build/audio/` – recorded clips for hands-free mode; see `src/build/audio/gen.py`.
- `src/texts.json` – the built-in library; `src/lib/*.txt` + `src/build/lib.py` were used to write texts 41+.
- `src/data/` – `words.json` (built by `src/build/mkwords.py`), `chars.json`, `parts.json`, `survival.txt`.
- `src/data/phrases.txt` – short phrases for HSK 1 and 2 words (`word: 中文 English | …`); `src/build/mkuses.py` turns them, plus common CC-CEDICT words, into `uses.json` for the "Used in" list.
- `src/assets/` – icons and subset Chinese fonts (`src/build/fonts.sh` rebuilds them).
- Repository root – the built offline app served by GitHub Pages. Do not edit these files by hand.
- `dist/claude/` – the build for the Claude artifact version (not committed).

## Change something

    python3 src/build/build.py   # rebuild root + dist/claude
    npm install && npx playwright install chromium
    npm test                     # offline, sync, flashcard and reader checks

Commit the source and the rebuilt root files together; CI fails if they differ.

## Data

- Vocabulary: [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (meanings from CC-CEDICT, CC BY-SA 4.0)
- Characters and components: [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) (Arphic Public License / LGPL)
- Handwriting: [Hanzi Writer](https://github.com/chanind/hanzi-writer) (MIT) with stroke data from [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data) (Arphic Public License); `src/build/mkstrokes.py` writes `strokes/`
- Fonts: Noto Serif SC, Noto Sans SC, LXGW WenKai, Zhi Mang Xing and Liu Jian Mao Cao (SIL Open Font License), subset to the characters the app uses
- Voices: [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) multi-lang v1.0 via [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache-2.0)
