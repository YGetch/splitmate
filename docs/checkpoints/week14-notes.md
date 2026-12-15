cat << 'EOF' > docs/checkpoints/week14-notes.md
# Week 14 Checkpoint: Testing, Validation, and Release Preparation

* **Project:** SplitMate - Shared Expenses & Group Budget Tracker
* **Team:** Vladyslav Olefir (`YGetch`), Daryna Nevska (`dn5973568-create`)
* **Date of checkpoint:** 14 December 2026
* **Repository:** https://github.com/YGetch/splitmate

## 1. Automated & Security Verification

* **Unit Tests (`tests/settle.test.js`):** Executed `node --test "tests/*.test.js"` — 4/4 tests passed (single debtor to multiple creditors, settled group with zero transfers, multiple debtors to single creditor, exact balance cancellation).
* **Middleware & Cookie Validation:** Verified `src/middleware/theme.js` against valid values (`light`, `dark`, `auto`) and malformed/unexpected inputs (`theme=evil`, invalid URI encoding), confirming safe fallback to `auto`.
* **Security Test Matrix (`docs/checkpoints/week13-security-tests.md`):** Executed negative security test cases `S1`-`S10` covering CSRF rejection (`403`), SQL injection attempts in login and group creation, stored XSS payload escaping, unauthorized group/role access (`403`), unauthenticated redirect (`302` to `/login`), `connect.sid` session regeneration, `bcrypt` password hashing, and `theme` cookie flags.

## 2. Final Integration & Release Checklist (Post-Merge)

* [ ] Merge Daryna's expense CRUD, filtering, receipt upload, and print report branch into `main`.
* [ ] Run W3C HTML Markup Validator and W3C CSS Validator on rendered pages and stylesheets, recording screenshots for the technical report.
* [ ] Verify responsive rendering and print layout (`@media print`) across `360px`, `768px`, and `1280px` viewports in Chrome DevTools.
* [ ] Perform clean-install verification in a fresh directory (`npm install`, `npm run db:init`, `npm start`) without pre-existing `node_modules` or `database/splitmate.db`.
* [ ] Re-run `npm run db:init` to reset demo data (`Alex`, `Maria`, `John`), finalize the 6-10 page technical report PDF, presentation slides, and <= 3-minute demo video, and package the final ZIP archive for VLE submission.
EOF