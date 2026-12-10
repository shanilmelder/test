# Add static HTML login page (frontend only)

- Branch: feature/add-static-html-login-page-frontend-only-655314
- Issue: #6
- Outcome: login.html + styles.css + login.js added, old login-plain test removed;
  `node --test` 33/33; verifier accepted. Lighthouse, cross-browser, layout and
  screen-reader checks left manual (no browser here).
- Learned: reviewers caught a too-loose test exemption regex and `disabled` stealing
  keyboard focus during loading. Fix briefs scoped to listed findings leave related
  assumptions.md lines stale (the "disabled button" line) — tell fixers to update
  assumptions lines touched by their change.
