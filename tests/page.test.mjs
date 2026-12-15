// Checks that need only Node: the page's safety rules, its click data, and that the
// README states the same limits as the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkPage } from './page-check.mjs';
import { html, readme, pageSound } from './helpers.mjs';

const s = pageSound();

test('page passes page-check (security policy and risky code)', () => {
  const failed = checkPage(html, []).filter(r => !r.ok);
  assert.deepEqual(failed, []);
});

test('policy allows only its fingerprints, blob: sound and a data: icon', () => {
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)[1];
  const directives = policy.split(';').map(d => d.trim().split(/\s+/)[0]).sort();
  assert.deepEqual(directives, ['base-uri', 'default-src', 'form-action', 'img-src', 'media-src',
    'require-trusted-types-for', 'script-src', 'style-src']);
  assert.match(policy, /media-src blob:;/);
  assert.match(policy, /img-src data:;/); // only for the empty icon, so no request for /favicon.ico
});

test('click data is whole MP3 frames: 1 silent, then 8 runs of 5', () => {
  const bytes = Buffer.from(s.CLICKS, 'base64');
  assert.equal(bytes.length, s.BYTES * (1 + s.SLOTS * s.RUN));
  for (let p = 0; p < bytes.length; p += s.BYTES) {
    // MPEG-1 Layer III, no CRC, 64 kbit/s, 48 kHz, no padding, mono
    assert.deepEqual([...bytes.subarray(p, p + 3)], [0xff, 0xfb, 0x54], `frame at ${p}`);
    assert.equal(bytes[p + 3] >> 6, 3, 'mono');
    // main_data_begin = 0: the frame doesn't borrow bits from earlier frames,
    // so frames can be put in any order.
    assert.equal((bytes[p + 4] << 1) | (bytes[p + 5] >> 7), 0, `frame at ${p} uses the bit reservoir`);
  }
});

test('one minute is a whole number of frames, so the loop keeps the tempo', () => {
  assert.equal(s.MINUTE, 2500);
  assert.equal(s.FRAME % s.SLOTS, 0);
});

test('fastest tempo leaves click runs apart, and a run fits before the minute ends', () => {
  const gapSlots = s.MINUTE * s.SLOTS / s.MAX;
  assert.ok(gapSlots >= s.RUN * s.SLOTS + s.SLOTS, `beats ${gapSlots} slots apart`);
});

test('build() makes a minute of frames with exactly bpm click runs', () => {
  const quiet = Buffer.from(s.CLICKS, 'base64').subarray(0, s.BYTES);
  for (const bpm of [s.MIN, 100, s.CPR, 120, 173, s.MAX]) {
    const mp3 = Buffer.from(s.build(bpm));
    assert.equal(mp3.length, s.MINUTE * s.BYTES);
    // Count where sound starts: a non-silent frame after a silent one.
    let starts = 0, before = true;
    for (let f = 0; f < s.MINUTE; f++) {
      const silent = mp3.subarray(f * s.BYTES, (f + 1) * s.BYTES).equals(quiet);
      if (before && !silent) starts++;
      before = silent;
    }
    assert.equal(starts, bpm, `${bpm} bpm`);
  }
});

test('README and page state the same tempo range and starting tempo', () => {
  assert.match(html, new RegExp(`min="${s.MIN}" max="${s.MAX}" step="1" value="${s.CPR}"`));
  assert.match(html, new RegExp(`>CPR ${s.CPR}<`));
  assert.match(html, new RegExp(`This page: ${s.MIN}&ndash;${s.MAX} beats a minute`));
  assert.match(readme, new RegExp(`${s.MIN} to ${s.MAX} beats a minute`));
  assert.match(readme, new RegExp(`starts at ${s.CPR} beats a minute`));
});
