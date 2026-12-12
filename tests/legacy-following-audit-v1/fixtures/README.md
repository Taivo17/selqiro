# Synthetic PostgreSQL catalog captures

`complete.json`, `empty.json` and `overflow.json` are compacted, unchanged JSON
envelopes from the native PostgreSQL 17.6 standalone fixture on 2026-12-12.
They contain synthetic object metadata only. Every target function throws if
called; the catalog query did not execute those functions or read application
rows. The nonce is the deliberate fixture value of 32 `a` characters.

The source query and execution evidence are `../catalog-fixture.mjs`,
`../proof.json` and `supabase/releases/legacy-following-audit-v1/catalog-query.sql`.
Parser tests mutate copies to check rejection of unknown fields, wrong runs,
unconfirmed privileges, widened scope and false completeness.
