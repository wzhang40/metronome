// Checks the sound itself. Needs ffmpeg (with libmp3lame) to decode the page's MP3
// independently of any browser, and to remake the click data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageSound } from './helpers.mjs';
import { make, decode, onset } from '../tools/make-clicks.mjs';

const s = pageSound();
const SLOT = s.FRAME / s.SLOTS;

// Sample numbers where a click begins: loud after at least 50 ms of quiet.
function onsets(pcm) {
  const out = [];
  let quietFor = Infinity;
  for (let i = 0; i < pcm.length; i++) {
    if (Math.abs(pcm[i]) > 1000) {
      if (quietFor > 0.05 * s.RATE) out.push(i);
      quietFor = 0;
    } else {
      quietFor++;
    }
  }
  return out;
}

// The data was made with LAME 3.100; other versions encode slightly differently, and
// write their own version into every frame, so only 3.100 can remake it byte for byte.
const data = make();
const lame = data.quiet.toString('latin1').match(/LAME[0-9.]+( \(beta \d+\))?/)[0];

test('click data in the page is what tools/make-clicks.mjs makes', { skip: lame !== 'LAME3.100' &&
    `ffmpeg uses ${lame}, not LAME3.100, so the bytes can't match` }, () => {
  assert.equal(Buffer.concat([data.quiet, ...data.runs]).toString('base64'), s.CLICKS);
  assert.equal(onset(data), s.ONSET);
});

for (const bpm of [s.MIN, 60, 100, s.CPR, 120, 137, 200, s.MAX]) {
  test(`${bpm} beats a minute: right count, each beat within 1.5 ms, loop seam too`, () => {
    const mp3 = Buffer.from(s.build(bpm));
    // Decode the minute twice in a row, as the looping player plays it.
    const pcm = decode(Buffer.concat([mp3, mp3]));
    const found = onsets(pcm);
    assert.equal(found.length, 2 * bpm);
    let worst = 0;
    found.forEach((at, j) => {
      const ideal = j * 60 * s.RATE / bpm + s.ONSET; // perfect timing, in samples
      worst = Math.max(worst, Math.abs(at - ideal));
    });
    // Slots are 144 samples (3 ms), so rounding to a slot is off by at most 72 samples;
    // allow 8 more for the threshold landing on a slightly different sample.
    assert.ok(worst <= SLOT / 2 + 8, `worst ${worst} samples (${(worst / 48).toFixed(2)} ms)`);
  });
}
