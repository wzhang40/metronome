# Security

## What it protects against

- **Injected code.** A Content Security Policy at the top of `index.html` starts from `default-src 'none'` and allows only the page's own script and style, by SHA-256 fingerprint, plus sound from `blob:` (made in the page's memory) and a `data:` icon. `require-trusted-types-for 'script'` makes Chrome and Edge refuse to turn text into code. `base-uri` and `form-action` are `'none'`.
- **Untrusted input.** The only input is the tempo. It is checked to be a whole number from 30 to 240 before use; anything else is refused and the last good tempo stays. Text is shown with `textContent` only; the page never turns text into HTML or code.
- **Leaks and tracking.** No network requests, storage, cookies, clipboard or outside files. The browser tests fail on any request other than the page and its own `blob:` sound.
- **Supply chain.** No run-time dependencies. Playwright, used only for tests, is pinned to an exact version with a lockfile. GitHub Actions are pinned to commit SHAs, with read-only permissions and no kept credentials.
- **Harm by design.** The flashing light is kept small, within the WCAG 2.3.1 flash limit (DECISIONS.md, D4).

## What it can't protect against

- Someone who can change the files in this repository or the GitHub Pages site.
- A compromised browser, operating system or device, or browser extensions that change pages.
- Misuse of the timing: the page is a timing aid, not a medical device, and its claims are limited to those in the README.

## Reporting a problem

Please report security problems privately. On GitHub, open this repository's **Security** tab and choose **Report a vulnerability**. If that option isn't there, open an issue asking for a private contact, and leave out the details of the problem.
