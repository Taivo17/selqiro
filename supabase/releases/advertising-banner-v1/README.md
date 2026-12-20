# Private advertising banner presentation

This incremental release replaces only
`advertising_drafts_private.valid_fields(text)`. It accepts the existing V2
creative unchanged and the V3 creative containing explicit banner/card
presentation, independent desktop/mobile fitting modes, normalized focus and
zoom. The nine text/audience fields retain their existing contract.

There is no table change, row backfill, asset rewrite, Storage policy change,
new RPC, new grant, paid activation or public advertisement delivery. The
single existing private image is retained; fit choices are non-destructive
metadata in the exact serialized draft covered by the existing revision/CAS
operation.

## Release boundary

The baseline is the complete installed `advertising-drafts-v1` catalog. The
new catalog differs only in the validator definition digest. Old release
sources and accepted ownership/location dependencies are pinned and never
rewritten by this builder or capture script.

`preflight.sql` and `verify.sql` are read-only metadata observations.
`apply.sql` takes the existing advertising advisory lock, requires the exact
baseline, replaces the function and verifies the entire target catalog in one
transaction. Unexpected grants, overloads, table definitions, policies or
dependency changes block the update. A second apply is refused; the installer
can recognize the exact `after` state and continue without another write.

The executing role must own the existing function and have the necessary
schema privileges. This release requires no delegated Storage policy
authority because it never touches Storage policies. `CREATE OR REPLACE`
retains the established function owner and private grants, which are also
verified in the complete catalog.

The mature installer's historical `selqiro-profile-news-release-v1` receipt
wire is retained. Here `news_verified` identifies the complete private
advertising catalog, not a public news or advertisement feature.

## Local verification

Run the isolated PostgreSQL 17.6 capture to generate sealed files:

```bash
node tests/advertising-banner/sql/capture.mjs --write
```

The capture first reconstructs and independently matches the accepted old
installation, then proves that only the validator body changes. It never
contacts a linked or hosted database. Without `--write`, it checks the frozen
catalogs and pins. The focused native tests verify the transaction, unchanged
V2 rows, exact V3 persistence, bounds/type parity, ownership, revision
conflicts and refusal on catalog drift:

```bash
node --test tests/advertising-banner/sql/banner.test.mjs
```
