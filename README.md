# Mandarin graded reader

A graded reader for learning written Mandarin: pop-up dictionary, graded texts, flashcards with spaced repetition. Works offline after the first visit and installs as an app from the browser menu. Progress can sync between devices through a private GitHub gist (paste a GitHub key with the `gist` scope under My words).

Live: https://cyril-schroeder-ox.github.io/mandarin-reader/

## Layout

- `src/index.src.html` – the whole app (HTML, CSS, JS). `__TEXTS__` is replaced with `src/texts.json` at build time.
- `src/texts.json` – the built-in library; `src/lib/*.txt` + `src/build/lib.py` were used to write texts 41+.
- `src/data/` – `words.json` (built by `src/build/mkwords.py`), `chars.json`, `parts.json`.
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
- Fonts: Noto Serif SC and Noto Sans SC (SIL Open Font License), subset
