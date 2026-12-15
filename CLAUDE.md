# Notes for Claude

This project follows https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md (the `safe-dev-principles` skill). In order of priority: safety, the core function, simplicity, portability. MIT licence. Discuss proposed directions briefly before building, and record decisions in DECISIONS.md and lessons in LESSONS.md.

## This project

- **What it is:** a metronome in one file, `index.html`, starting at the CPR rate (110) and adjustable from 30 to 240. It builds one minute of MP3 from pre-made frames and loops it. Live at https://wzhang40.github.io/metronome/
- **Files:**
  - `index.html`: the page
  - `tools/make-clicks.mjs`: makes the click data pasted into the page; needs ffmpeg
  - `TUTORIAL.md`, `SECURITY.md`, `DECISIONS.md`, `LESSONS.md`
  - `tests/` (with `page-check.mjs` copied from the workbench) and `.github/workflows/test.yml`
- **Before every commit:** `npm test` and `npm run test:sound` pass. When the page's behaviour changes, also `npm run test:browser`.
- **After editing `index.html`:** `node tests/page-check.mjs index.html --fix-fingerprints`.
- **Must stay true:**
  - No Web Audio, WebAssembly, WebGL or web fonts; no network, storage or outside files.
  - The policy adds only `media-src blob:` and `img-src data:` to `default-src 'none'`.
  - `MIN`, `MAX` and `CPR` match the slider, the page's note and the README (a test checks).
  - The light stays at most 120 px across (DECISIONS.md, D4).
  - The README's claims table says how each claim is known, with dates.
