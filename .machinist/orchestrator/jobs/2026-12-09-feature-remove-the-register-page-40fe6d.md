# Remove the register page (issue #4)
- Branch: feature/remove-the-register-page-40fe6d. Mode: small. Outcome: review accepted, checks green (node --test 21/21), PR opened.
- Deleted register.html + its test, removed Register links from index.html/login.html, added test/no-register.test.js.
- Learned: issue text described a control plane (Go server, npm, dist) that does not exist here; mapping intent onto the static pages worked, with the mismatch recorded in assumptions.md.
- Learned: when removing a feature, also prune assumptions.md lines that describe it (they become false; reviewers flag them).
