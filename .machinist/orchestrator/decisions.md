# Decisions

- 2026-12-08: "Create a login page only using plain html" while `index.html` (a login
  page with inline CSS/JS) already exists → add a new `login.html` with no CSS and no
  JS rather than rewriting `index.html`, so earlier work and its tests stay intact.
  Form uses `method="post"` so the password never lands in the URL.
- 2026-12-08: `login.html` keeps `minlength="8"` on the password for parity with
  `index.html`; flagged as an open question in the PR (sign-in forms may not want it).
- 2026-12-09: Issue #4 "Remove the register page" names `internal/controlplane/web`,
  a server endpoint, `npm test` and `go test`, none of which exist. Proceeded instead of
  stopping: deleted `register.html`, removed its links, and rely on the static host's 404
  for the old URL. Checks stay `node --test`.
- 2026-12-10: Issue #6 (static login page with HTML/CSS/JS) reuses the name `login.html`
  the owner had just deleted; the old `test/login-plain.test.js` goes with it. The issue's
  "Sign up" placeholder link conflicts with `test/no-register.test.js`; the spec decides.
- 2026-12-10: Issue #6 resolved the "Sign up" conflict by exempting only the exact
  `<a href="#">Sign up</a>` placeholder in `test/no-register.test.js`. Review changed the
  spec: loading uses `aria-disabled` instead of `disabled` (keyboard focus), and the
  password toggle drops `aria-pressed` (its label changes Show/Hide instead).
