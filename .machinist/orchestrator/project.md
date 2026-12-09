# Project: shanilmelder/test

A tiny static website: standalone HTML pages at the repo root, no build, no
dependencies, no backend, no package.json.

## Files
- `index.html` — login page ("Sign in"): email + password, inline `<style>` and
  inline `<script>` with `validateLogin(email, password)`; valid submit only shows
  a demo message. No links to other pages.
- No register/sign-up page: `register.html` was removed (issue #4, 2026-12-09).
  `test/no-register.test.js` asserts it is absent and that no root `.html` page
  mentions register / sign up / create account.
- `login.html` — plain-HTML login page: no CSS, no JS, no `<style>`/`<script>`/`style=`/
  event handlers. Form `method="post"`, no action; browser-native validation only.
  Not linked from other pages. Tests: `test/login-plain.test.js` (regex, comments stripped).
- `test/*.test.js` (`login.test.js`, `login-plain.test.js`, `no-register.test.js`) — Node built-in test runner tests. They read the HTML file as a
  string, regex-check markup, and run the inline `<script>` in `node:vm`.
- `assumptions.md` — running list of assumptions made by job runs (one line each,
  appended per job).

## Commands
- Test: `node --test` (from repo root; Node 22 available). No linter, no type checker.
- No browser (Playwright etc.) is available in the job environment.
