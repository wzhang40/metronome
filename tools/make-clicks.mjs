// Makes the click sounds that index.html stitches into an MP3 file.
//
//   node tools/make-clicks.mjs            print the data block to paste into index.html
//
// Needs ffmpeg with libmp3lame (tested with ffmpeg 6.1.1, LAME 3.100). Uses no network.
//
// Why MP3, and why pieces: iPhone Lockdown Mode turns off the Web Audio API and plays
// only some formats (MP3 and AAC, not WAV), so the page can't simply calculate a WAV
// file. It can't encode MP3 either. But an MP3 file is a chain of short "frames"
// (1152 samples = 24 ms at 48 kHz). With the bit reservoir off, a frame of silence
// is the same bytes every time, and a click encoded after silence is a fixed run of
// frames. So the page builds any tempo by laying click runs into a row of silent
// frames. To place a click more finely than 24 ms, there are 8 versions of the run,
// with the click starting 0, 3, 6 ... 21 ms into the run (one "slot" = 144 samples
// = 3 ms). See TUTORIAL.md.

import { execFileSync } from 'node:child_process';

export const RATE = 48000;          // samples per second
export const FRAME = 1152;          // samples per MP3 frame (MPEG-1 Layer III)
export const SLOTS = 8;             // click positions per frame
export const SLOT = FRAME / SLOTS;  // 144 samples = 3 ms
export const RUN = 5;               // frames kept per click run (120 ms)
const BEFORE = 10;                  // silent frames before the click in the encoded test signal
const FIRST = BEFORE - 1;           // the run starts one frame early, for the encoder's look-ahead
const TOTAL = 30;                   // frames in the encoded test signal

// The click: a 2000 Hz tone that rises in 1 ms and dies away (time constant 8 ms), 30 ms long.
export function click() {
  const n = Math.round(0.030 * RATE);
  const out = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const envelope = Math.min(1, t / 0.001) * Math.exp(-t / 0.008);
    out[i] = Math.round(26000 * envelope * Math.sin(2 * Math.PI * 2000 * t));
  }
  return out;
}

// Encode 16-bit mono samples as constant-bit-rate MP3: 64 kbit/s, 48 kHz, no bit
// reservoir (so every frame stands alone), no header tags.
export function encode(samples) {
  return execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error',
    '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', '-',
    '-c:a', 'libmp3lame', '-b:a', '64k', '-reservoir', '0',
    '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'],
  { input: Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength) });
}

// Decode MP3 bytes to 16-bit mono samples.
export function decode(mp3) {
  const pcm = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error',
    '-f', 'mp3', '-i', '-', '-f', 's16le', '-ac', '1', '-ar', String(RATE), '-'],
  { input: mp3, maxBuffer: 1 << 28 });
  return new Int16Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 2);
}

// Split MP3 bytes into frames. At 64 kbit/s and 48 kHz every frame is 192 bytes.
export function frames(mp3) {
  const out = [];
  for (let p = 0; p < mp3.length; p += 192) {
    if (mp3[p] !== 0xff || mp3[p + 1] !== 0xfb || mp3[p + 2] !== 0x54) {
      throw new Error(`unexpected frame header at byte ${p}`);
    }
    out.push(mp3.subarray(p, p + 192));
  }
  return out;
}

export function make() {
  const silent = frames(encode(new Int16Array(TOTAL * FRAME)));
  const quiet = silent[TOTAL / 2];
  if (!silent.every(f => f.equals(quiet))) throw new Error('silent frames differ');
  const tone = click();
  const runs = [];
  for (let k = 0; k < SLOTS; k++) {
    const signal = new Int16Array(TOTAL * FRAME);
    signal.set(tone, BEFORE * FRAME + k * SLOT);
    const f = frames(encode(signal));
    // Every frame outside the kept run must be the silent frame, or the run isn't self-contained.
    f.forEach((x, i) => {
      if ((i < FIRST || i >= FIRST + RUN) && !x.equals(quiet)) {
        throw new Error(`click ${k}: frame ${i} lies outside the kept run`);
      }
    });
    runs.push(Buffer.concat(f.slice(FIRST, FIRST + RUN)));
  }
  return { quiet, runs };
}

// Where the click is heard, in samples after the start of its run, as ffmpeg decodes it.
export function onset({ quiet, runs }) {
  const pcm = decode(Buffer.concat([quiet, quiet, runs[0], quiet, quiet]));
  const i = pcm.findIndex(v => Math.abs(v) > 1000);
  return i - 2 * FRAME;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const data = make();
  const b64 = Buffer.concat([data.quiet, ...data.runs]).toString('base64');
  console.log(`// ${data.runs.length} click runs of ${RUN} frames, after 1 silent frame; made by tools/make-clicks.mjs`);
  console.log(`const ONSET = ${onset(data)}; // samples from the start of a run to where the click is heard`);
  console.log('const CLICKS =');
  for (let i = 0; i < b64.length; i += 76) {
    console.log(`  '${b64.slice(i, i + 76)}'${i + 76 < b64.length ? ' +' : ';'}`);
  }
}
