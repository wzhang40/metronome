// Opens index.html in real browser engines and uses it like a person would.
//   ENGINES=chromium,firefox,webkit npm run test:browser
// CHANNEL=chrome uses the installed Google Chrome instead of Playwright's Chromium.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import * as playwright from 'playwright';

const pageUrl = pathToFileURL(new URL('../index.html', import.meta.url).pathname).href;
const engines = (process.env.ENGINES || 'chromium').split(',');

// Count how often the light turns on during `seconds`.
async function flashes(page, seconds) {
  return page.evaluate(ms => new Promise(resolve => {
    const light = document.getElementById('light');
    let count = 0, on = light.classList.contains('on');
    const watch = new MutationObserver(() => {
      const now = light.classList.contains('on');
      if (now && !on) count++;
      on = now;
    });
    watch.observe(light, { attributes: true });
    setTimeout(() => { watch.disconnect(); resolve(count); }, ms);
  }), seconds * 1000);
}

for (const name of engines) {
  test(`${name}: plays, flashes at the tempo, changes tempo, stops; no errors, no requests`, async () => {
    const browser = await playwright[name].launch(
      name === 'chromium' && process.env.CHANNEL ? { channel: process.env.CHANNEL } : {});
    try {
      const page = await browser.newPage();
      const problems = [];
      page.on('console', m => { if (m.type() === 'error') problems.push(m.text()); });
      page.on('pageerror', e => problems.push(e.message));
      // The only requests allowed: the page itself, and the sound it makes in memory (blob:).
      page.on('request', r => {
        if (r.url() !== pageUrl && !r.url().startsWith('blob:')) problems.push(`request: ${r.url()}`);
      });
      await page.goto(pageUrl);

      assert.equal(await page.textContent('#bpm'), '110');
      await page.click('#start');
      await page.waitForFunction(() => document.getElementById('start').textContent === 'Stop',
        null, { timeout: 10000 });
      // Let the first beat arrive, then count flashes for 6 s: 110 a minute is 11.
      await page.waitForTimeout(500);
      const at110 = await flashes(page, 6);
      assert.ok(Math.abs(at110 - 11) <= 1, `110 bpm: ${at110} flashes in 6 s`);

      for (let i = 0; i < 10; i++) await page.click('#faster');
      assert.equal(await page.textContent('#bpm'), '120');
      await page.waitForTimeout(1000); // the tempo change waits 250 ms, then restarts
      const at120 = await flashes(page, 6);
      assert.ok(Math.abs(at120 - 12) <= 1, `120 bpm: ${at120} flashes in 6 s`);

      // The slider, by keyboard: End and Home go to the limits.
      await page.focus('#rate');
      await page.keyboard.press('End');
      assert.equal(await page.textContent('#bpm'), '240');
      await page.keyboard.press('Home');
      assert.equal(await page.textContent('#bpm'), '30');
      await page.click('#slower'); // can't go below the limit
      assert.equal(await page.textContent('#bpm'), '30');
      await page.click('#cpr');
      assert.equal(await page.textContent('#bpm'), '110');

      await page.click('#start');
      await page.waitForFunction(() => document.getElementById('start').textContent === 'Start',
        null, { timeout: 10000 });
      assert.equal(await page.evaluate(() => document.getElementById('light').classList.contains('on')), false);
      assert.equal(await page.textContent('#status'), '');
      assert.deepEqual(problems, []);
    } finally {
      await browser.close();
    }
  });
}
