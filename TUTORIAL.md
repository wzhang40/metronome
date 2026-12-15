# How the metronome works

This explains `index.html` step by step, for a reader with no background in sound or web pages.

## 1. The problem: making a sound at an exact time

A metronome must click at exactly even times. Web pages have a precise sound tool, the Web Audio API, but iPhones in Lockdown Mode turn it off. They also refuse WAV, the simplest sound file a page could calculate itself. They still play MP3 and AAC files through the basic audio player (the `<audio>` element), but that player starts a sound up to a few tenths of a second late, which is far too uneven to start each click separately.

So the page doesn't start each click. It makes **one sound file that is a whole minute long, with every click already in it at the right place**, and plays that file on a loop. The timing is then decided by the file, sample by sample, not by when the page asks for a sound.

## 2. MP3 frames

A sound file is a list of numbers, called samples: here 48,000 a second. An MP3 file stores them in **frames** of 1,152 samples (24 ms) each. At the settings used here (64 kbit/s, mono), every frame is exactly 192 bytes.

Normally a frame may borrow spare space from earlier frames (the "bit reservoir"). With that switched off, each frame stands alone. Two facts follow, and the tests check both:

- A frame of silence is always the same 192 bytes.
- A click that comes after silence is always the same short run of frames.

So a file with clicks anywhere can be made by copying: fill a row of frames with silence, then copy a click's run of frames where each click should go. No MP3 encoder is needed in the page. The result is exactly the file an encoder would have made for that sound.

## 3. Placing clicks finer than a frame

Copying whole frames could only place a click every 24 ms, so a click could be 12 ms early or late. To do better, there are 8 versions of the click run, made with the click starting 0, 3, 6, ... 21 ms into it. Each 3 ms step is called a **slot** (144 samples). A minute is 2,500 frames, or 20,000 slots.

For a tempo of `bpm` beats a minute, beat number `j` belongs at slot `j × 20000 / bpm`. The page rounds that to the nearest slot, so each click is at most half a slot (1.5 ms) from perfect, far below what people can hear. Version `slot mod 8` of the click goes into frame `floor(slot / 8)`.

Because a minute is a whole number of frames and holds exactly `bpm` beats, the loop joins without a gap or a jump: the average tempo is exact.

Each click run is 5 frames (120 ms). At the fastest tempo, 240, beats are 250 ms apart, so runs never overlap.

## 4. The code, in order

1. **`ONSET` and `CLICKS`**: the pre-made data, about 8 KB written as base64 text. It is one silent frame, then the 8 click runs. `ONSET` is how far into a run the click is heard (2,260 samples, about 47 ms, mostly the encoder's own delay).
2. **`build(bpm)`**: makes the minute of MP3 described in section 3.
3. **`setTempo(value)`**: accepts only whole numbers from 30 to 240, and otherwise keeps the old tempo and shows a message. While playing, it waits 250 ms for the tempo to stop changing, then restarts.
4. **`play()`**: wraps the MP3 bytes in a `Blob`, gives it a `blob:` address that exists only in this page's memory, and plays it on a loop.
5. **`draw()`**: on every screen refresh, reads how far the player has got (`audio.currentTime`) and lights the circle for the first 0.1 s of each beat. Following the player's own clock keeps light and sound together. Firefox and WebKit move `currentTime` forward in coarse steps, which can skip a whole 0.1 s flash, so `soundTime()` carries the time forward between steps with the page's own clock, for at most 0.5 s.
6. **`keepAwake()`**: asks the browser to keep the screen on while playing (the Screen Wake Lock API). If the browser can't, nothing else changes.

## 5. How to verify it yourself

- `node tools/make-clicks.mjs` remakes the click data from scratch with ffmpeg; `npm run test:sound` checks it matches the page.
- `npm run test:sound` also decodes whole minutes at 8 tempos with ffmpeg, an MP3 decoder independent of any browser, finds every click, and checks each one against perfect timing, including across the loop.
- `npm run test:browser` uses the page in real browsers and counts the flashes.
- By ear: start it next to another metronome or a stopwatch at 60 beats a minute.

## 6. How to modify it

- **A different click sound:** change `click()` in `tools/make-clicks.mjs`, run it, and paste its output into `index.html`. Keep it under 50 ms so each run fits in 5 frames; the tool stops with an error if it doesn't.
- **A wider tempo range:** change `MIN` and `MAX`, the slider's `min` and `max`, the note on the page and the README. `MAX` must stay below 500 so runs don't overlap (a test checks that).
- **After any change to the script or style:** `node tests/page-check.mjs index.html --fix-fingerprints`.

## Standards

- MP3: ISO/IEC 11172-3 (MPEG-1 Audio Layer III). Frame header and `main_data_begin` layout: section 2.4.1.
- [HTML media elements](https://html.spec.whatwg.org/multipage/media.html) and [Content Security Policy Level 3](https://www.w3.org/TR/CSP3/).
- [Screen Wake Lock API](https://www.w3.org/TR/screen-wake-lock/).
- [WCAG 2.2, success criterion 2.3.1, Three Flashes or Below Threshold](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html).
