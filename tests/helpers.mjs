// Shared by the tests: read index.html and run its sound-building code in Node.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
export const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

// The page's script, from the click data up to (not including) the part that uses the page.
// That part needs no browser, so Node can run it exactly as written.
export function pageSound() {
  const script = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
  const from = script.indexOf('const ONSET');
  const to = script.indexOf('const $ =');
  if (from < 0 || to < 0) throw new Error('markers not found in index.html');
  const code = script.slice(from, to) +
    ';({ ONSET, CLICKS, RATE, FRAME, BYTES, SLOTS, RUN, MINUTE, MIN, MAX, CPR, build })';
  return vm.runInNewContext(code, { atob, Uint8Array, Math });
}
