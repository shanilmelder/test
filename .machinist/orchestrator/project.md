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
- `login.html` + `styles.css` + `login.js` — static login page (issue #6, 2026-12-10):
  `novalidate` form, email/password/remember, show-password toggle, inline errors on
  blur/submit, mocked 1000 ms loading (`aria-disabled`, not `disabled`) then success.
  Colours/spacing are CSS custom properties on `:root`. Placeholder "Forgot password?"
  and "Sign up" links (`href="#"`). The old plain no-CSS/JS `login.html` and
  `test/login-plain.test.js` are gone.
- `test/*.test.js` (`login.test.js` for index.html, `login-page.test.js` for login.html,
  `no-register.test.js`) — Node built-in test runner tests. They read the HTML file as a
  string, regex-check markup, and run the inline `<script>` in `node:vm`.
  `login-page.test.js` loads `login.js` in `vm` with a fake DOM and fake `setTimeout`, and
  computes WCAG contrast from the `:root` custom properties.
- `assumptions.md` — running list of assumptions made by job runs (one line each,
  appended per job).

## Commands
- Test: `node --test` (from repo root; Node 22 available). No linter, no type checker.
- No browser (Playwright etc.) is available in the job environment.
