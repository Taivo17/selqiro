# Public avatar projection repair — 2026-12-05

Bound to the accepted read-only inventory at 2026-12-05 12:09 UTC and source commit 0e1558ce003025d872554e450e2786b59164024d. See `contract.json` for the exact project, instance, source report digest, before/after fingerprints, contexts and limits.

Four `modules/` files are complete current PostgreSQL function definitions with exactly five output expressions changed. `apply.sql` is the assembled transaction with exact pre/post catalog checks; `verify.sql` is a separate read-only classifier. `precondition.sql` and `postcondition.sql` are the corresponding guard source sections. `expected-catalog.json` preserves the full non-body metadata. `sql-manifest.json` binds those ten files.

Use the reviewed Mac updater described in `docs/continuity/LISTING_SPEED_INSTALL_20261205.et.md`; do not paste individual modules into production or repeat older installers. The updater replaces the one query nonce, persists a mutation intent, sends at most one apply request and confirms the committed catalog with a separate read-only transaction. An apply response alone is provisional. No application rows, objects, permissions or historical releases are changed.

The already accepted 82 projection checks and 21 new transaction/binding checks use native PostgreSQL 17.6 with synthetic isolated fixtures. Evidence is linked in `docs/continuity/LISTING_SPEED_ACCEPTANCE_20261205.json` and preserved in the external updater package. They do not prove a Mac build, hosted apply, browser latency or 100000-user capacity.

This directory is an immutable repair record. A future change must bind a new current catalog and create a new repair; do not silently replace this release. Advisory locking coordinates this updater. When existing privileges allow, four target catalog rows are additionally locked; no catalog privileges are granted. Without those optional locks, unrelated simultaneous manual DDL is outside the concurrency guarantee.
