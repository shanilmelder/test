# Decisions

- 2026-12-08: "Create a login page only using plain html" while `index.html` (a login
  page with inline CSS/JS) already exists → add a new `login.html` with no CSS and no
  JS rather than rewriting `index.html`, so earlier work and its tests stay intact.
  Form uses `method="post"` so the password never lands in the URL.
- 2026-12-08: `login.html` keeps `minlength="8"` on the password for parity with
  `index.html`; flagged as an open question in the PR (sign-in forms may not want it).
