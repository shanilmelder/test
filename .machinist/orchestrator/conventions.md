# Conventions

- No CLAUDE.md or AGENTS.md in the repo.
- Each page is one self-contained HTML file at the repo root; no external assets,
  no frameworks, no npm packages.
- No backend: forms have no `action` attribute and pages make no network calls
  (`fetch`/`XMLHttpRequest`); tests assert this.
- Tests: `node:test` + `node:assert`, one `test/<page>.test.js` per page, reading the
  HTML with `fs` and asserting with regexes; inline JS is exercised via `node:vm`.
  First line comment: `// Run with: node --test`.
- Style: 2-space indent, `<!DOCTYPE html>`, `lang="en"`, `<label for=...>` on every
  input, `autocomplete` hints on credential fields.
- Every unclear choice goes as one line in `assumptions.md` (append, don't rewrite).
- Regex-based HTML tests: strip `<!-- -->` comments before positive assertions, check
  controls sit inside the `<form>`, and mutation-check new tests (temporarily break the
  page, see the test fail, restore with `git checkout --`).
- assumptions.md lines must describe real behaviour; reviewers check them (e.g. a POST to
  a static host returns 501/405 — reproduce with `python3 -m http.server` + `curl -X POST`).
- Removing a feature: delete its page and test, its links, now-unused CSS, and any
  assumptions.md lines describing it (assumptions.md is otherwise append-only).
- Issues may be written for a different stack (e.g. "control plane", Go, npm); map the
  intent onto this static repo and record the mapping in assumptions.md.
- Pages may now use separate `.css`/`.js` files at the repo root (login.html does); keep
  them dependency-free and openable via `file://`.
- Busy/loading buttons use `aria-disabled="true"` + a JS guard, never `disabled`, so
  keyboard focus is not dropped. Toggle buttons that change their label do not also use
  `aria-pressed`.
- Test exemptions (e.g. the "Sign up" placeholder in no-register.test.js) must match the
  exact allowed markup and come with negative samples proving near-misses still fail.
