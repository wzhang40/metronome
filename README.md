# Metronome

A metronome in one web page. It starts at 110 beats a minute, the middle of the 100 to 120 chest compressions a minute that CPR guidelines ask for, and you can change it from 30 to 240 beats a minute for anything else. It clicks and flashes a light on each beat.

**Live:** https://wzhang40.github.io/metronome/

It is a timing aid only. It doesn't teach CPR and isn't a medical device.

## How to use it

- **Start / Stop** plays or stops the clicks.
- **&minus; and +** change the tempo by one beat a minute; the slider changes it faster. A change while playing restarts the clicks at the new tempo after a quarter of a second.
- **CPR 110** goes back to 110.
- The screen is kept on while it plays, where the browser allows it.

## Limits

| Limit | Why |
| --- | --- |
| 30 to 240 beats a minute, whole numbers only | Enough for CPR and most music. The page refuses anything else. |
| Each click is within 1.5 ms of perfect timing | Clicks are placed on a 3 ms grid. The average tempo is exact. |
| One click sound, no accents or time signatures | Not needed for the core function. |
| The light is at most 120 px across | A small flashing area keeps flashing within the WCAG 2.3.1 limit (see DECISIONS.md, D4). |
| Your device's volume and mute settings apply | The page plays through the browser's normal audio player. |
| A tempo change restarts the beat | The sound is one prepared minute of audio, made again for each tempo. |

## What it does and doesn't do, and how that is known

| Claim | How it is known |
| --- | --- |
| Correct number of clicks, each within 1.5 ms, also across the loop from one minute to the next, at 8 tempos | Tested automatically: ffmpeg decodes the page's own MP3 (`npm run test:sound`) |
| Plays, flashes at the right rate, changes tempo, stops, with no errors and no network requests | Tested automatically in Chromium, Firefox and WebKit on Linux (`npm run test:browser`, run by GitHub on every change); in Google Chrome on Linux on 15 December 2026 |
| Works from a downloaded file, offline | Tested automatically: the browser tests open the file directly and allow no requests |
| Works on iPhone, including in Lockdown Mode | **Expected, not yet tested on a device.** It uses MP3 through the basic audio player, which Lockdown Mode allows (see DECISIONS.md, D1). |
| Keeps the screen on | Expected where the browser supports the Screen Wake Lock API; not tested |

## Safety

The page uses no network, no storage, no cookies and no outside files. A strict security policy allows only its own script and style, and sound made in memory. See [SECURITY.md](SECURITY.md).

## How it works

The page holds about 8 KB of pre-made MP3 pieces: one frame of silence, and a short click in 8 versions that start 3 ms apart. To make a tempo, it lays clicks into a minute of silent frames and plays that minute on a loop. [TUTORIAL.md](TUTORIAL.md) explains it step by step.

## How to edit

- Everything is in `index.html`. After changing its script or style, update the fingerprints in its security policy:
  `node tests/page-check.mjs index.html --fix-fingerprints`
- The click sound comes from `tools/make-clicks.mjs` (needs ffmpeg). To change it, edit that file, run `node tools/make-clicks.mjs`, and paste its output over the `ONSET` and `CLICKS` lines in `index.html`.
- The tempo limits are `MIN`, `MAX` and `CPR` in `index.html`; the slider, the text on the page and this README must say the same, and a test checks that.

## How to test

```bash
npm test                     # Node only: safety policy, click data, limits match this README
npm run test:sound           # needs ffmpeg: decodes the sound and checks every click's timing
npm install && npx playwright install
npm run test:browser         # real browsers; ENGINES=chromium,firefox,webkit picks them
```

## Sources

- CPR rate: American Heart Association, [2025 Guidelines, Part 7: Adult Basic Life Support](https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support) ("a rate of 100 to 120/min"), and the European Resuscitation Council Guidelines 2025, as summarised by the [Resuscitation Council UK](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines) ("100&ndash;120 min&#8209;1").
- `tests/page-check.mjs` is copied from [wzhang40/workbench](https://github.com/wzhang40/workbench/tree/main/tools/page-check) at commit 062ded3 (14 December 2026).
- The click data was encoded with LAME 3.100 through ffmpeg. The data is this project's own sound; MP3 patents have expired.

## Licence

MIT, see [LICENSE](LICENSE).
