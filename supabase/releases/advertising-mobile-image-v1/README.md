# Optional private advertising phone image

This incremental release extends the installed multilingual advertising review
release at source commit `170733a13a095105e0bdb7d586971a7bfe875b70`. It adds one
optional phone asset to the same draft and review version. The main image stays
the phone fallback. Desktop banners remain 5:1 and phone banners remain 2:1.

## Bounded changes

- Nullable `advertising_drafts_private.drafts.mobile_photo_id`, with an explicit
  main-required/different-ID constraint and a partial reference index.
- Eleven allowlisted function-body replacements for draft serialization/save,
  attachment quotas, exact asset reads, both-role cleanup protection, review
  snapshot/completeness and the `mobile_original` AI finding label.
- No new tables, RPC signatures, API grants, buckets, Storage policies,
  provider resources, public advertising or paid activation.
- Existing draft/review data and every historical release file are retained.
  Existing one-image JSON shapes and review snapshot digests stay identical.

New clients send `mobilePhotoId` explicitly as a UUID or null. Null removes the
phone role; omitted legacy fields retain an already attached phone image. Both
roles must reference ready, unclaimed, undeleted assets bound to the exact same
account, identity and draft. Replacing/removing either image advances the draft
revision and invalidates prior review results. Existing immutable upload keys,
bounded cleanup leases and readback-only unknown writes are unchanged.

## Guarded installation

The source parts `00_schema.sql` through `04_ai_validation.sql` are combined into
`changes.sql`. Native PostgreSQL 17.6 capture produces the complete before/after
catalog and verifies that all objects outside the declared allowlist remain
exactly unchanged, including ownership, RLS, privileges and Storage policy.

`preflight.sql` and `verify.sql` are read-only. `apply.sql` requires the exact
retained catalog and administrator ownership, takes the existing release locks,
applies the bounded change in one transaction and checks the exact new catalog
before commit. Its receipt follows commit; the installer must additionally read
the installed catalog independently. An unknown catalog never authorizes apply,
and a repeated apply is refused. The existing pinned CLI and historical receipt
envelope are retained.

Apply the SQL release before deploying code that sends the new optional field.
The older SQL validator deliberately rejects unknown save keys, so a client
deployment alone cannot install this feature. This folder does not authorize or
perform a hosted database call.

## Local verification

The fixture uses isolated PostgreSQL 17.6 with synthetic identities and assets:

```sh
ADVERTISING_NATIVE_PG_RUNTIME=/path/to/runtime/node_modules node tests/advertising-mobile-image/sql/capture.mjs --write
ADVERTISING_NATIVE_PG_RUNTIME=/path/to/runtime/node_modules node --test tests/advertising-mobile-image/sql/*.test.mjs
node --test tests/advertising-mobile-image/protocol.test.cjs tests/advertising-mobile-image/server.test.cjs
```

The tests cover exact legacy preservation, owner/draft validation, both asset
bindings, stale versions and late AI results, protected cleanup and detach grace,
legacy omission versus explicit removal, upload admission for two attached
assets, wrong/unknown acknowledgements, unchanged permissions and guarded apply
under a non-superuser project administrator. No provider, real user account,
hosted database or public advertisement is touched.
