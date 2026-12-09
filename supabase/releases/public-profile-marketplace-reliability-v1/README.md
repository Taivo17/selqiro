# Public profile marketplace reliability repair

## Scope

Replaces only `public.get_public_profile_marketplace_v2(text,uuid,integer,integer)`.
The accepted source base is `88f551859c8fc9d10247c48c0d520478202e2ec5`.
The exact previously installed definition comes from
`supabase/releases/listing-offer-terms-v1/07_profile.sql`. The unchanged
`public_url` and `slot_url` media helpers come from
`supabase/repairs/20261120_profile_media/apply.sql`. The accepted current
`slot_asset` helper comes from the later
`supabase/repairs/20261120_profile_media_load/apply.sql` repair. Their exact
PostgreSQL definition hashes are pinned in `contract.json`.

The original 9 December installer stopped during its read-only preflight:
HTTP 400, an unsupported SQLSTATE, no apply request and no commit or push.
Its sanitized report did not retain the failing guard. Source review found
that the original release incorrectly pinned `slot_asset` to the older media
installation. The later media-load repair was already accepted in the source
history. Native PostgreSQL reproduction of that exact later definition rejects
the original guard with `P0001` / `public_profile_reliability_media_helper_drift`.
This establishes the source-contract defect; it does not recover the discarded
production error text.

The continuation corrects only that expected helper hash to
`1854ad13b647f7ee040bff34bbdcda5f8ed5d7780a570c12229a541d1a17b29a`.
It does not replace the helper or permit both old and new definitions. The
target query replacement and every authority check remain unchanged. A fresh
preflight still rejects any different helper or other unrecognized state.

The prior function repeats `identity_profiles.avatar_url` in every card and
materializes every complete eligible card before pagination. A bounded public
read of Garaaz failed with SQLSTATE `57014`; a one-card response reached a 3 MB
capture limit inside the legacy avatar field. The profile header already uses
the managed media slot. A successful Taivo Garaaz response repeated the same
117,423-character inline avatar eight times. The diagnosis contains no captured
photo bytes or credentials in its retained evidence.

The replacement resolves the current managed avatar once, respecting explicit
removal. It permits a legacy HTTPS fallback only up to 2,048 bytes without
control characters. An unusable avatar is `null`; it does not hide a listing.
Listing eligibility, category descendants, two-way blocking, canonical account
ownership, total counts and mixed ordering remain the same. Full cards and
image selection are built only after `LIMIT`/`OFFSET`.

## Apply boundary

Use the separately sealed `selqiro-v2-piltide-ja-profiili-jatk-20261209`
continuation updater. The SQL files deliberately contain unresolved per-request and
preflight bindings and are not standalone copy-and-paste commands.

1. `preflight.sql` checks the current PostgreSQL execution context, exact old
   or already-installed definition, helper definitions and privileges, and the
   existing V1 retirement fences. It hashes catalog metadata only.
2. The updater obtains a fresh matching pre-apply receipt. `apply.sql` binds
   both original fingerprints, requires the exact before definition and takes
   an advisory transaction lock. It replaces that one function in a transaction.
3. Before commit it checks the exact after definition and the unchanged catalog
   authority. The authority fingerprint omits only the changed function's
   pinned body and definition hashes; separate metadata retains its owner,
   grants, signature, language, attributes and configuration.
4. The apply receipt is returned only after commit. `verify.sql` performs an
   independent read of the committed after state. An uncertain network outcome
   never authorizes a second apply; the updater uses its one-write journal and
   bounded readback path.

No ACL, row policy, role, schema or other function is changed. The wrappers do
not read account/content rows, modify application data or invoke the Storage
management API. Existing V1 closure is a prerequisite, not another mutation in
this release. Full catalog fingerprints protect relevant non-system function
definitions, table/column grants, policies, indexes, constraints and role
memberships against differences between the accepted preflight and readback.

The receipt is exactly 14 fields in a one-row `result` envelope. It is bounded
to 8 KiB and rejects duplicate keys, unknown fields, weak booleans, invalid
hashes, unbound nonces and invalid stage/commit combinations. Its `read_only`
flag describes the metadata receipt; `apply_committed` explicitly identifies
the one apply transaction.

## Local verification and limitations

`build_release.py` deterministically generates preflight/apply/verify and the
strict receipt parser from the source files named in `fingerprints.json`.

The isolated PostgreSQL fixture installs the actual old/new profile query and
the current accepted media helpers, including the later media-load repair.
Account availability and horse-publication eligibility
use clearly identified synthetic adapters; the existing production helper
graph is not reimplemented or claimed to have been fully exercised.

The native tests cover query equivalence, both block directions, canonical
business ownership, expiry, pagination, category scope, managed-avatar
replacement/removal, oversized legacy data, the existing TypeScript parser and
denied direct private reads. Guarded-wrapper tests exercise the real generated
SQL against a separate catalog fixture with empty legacy tables and exact
retirement fences. Neither fixture reads production account data.

The continuation regression verifies the exact historical guard bytes, proves
the old pin rejects the accepted current helper, and checks that the corrected
pin rejects both the obsolete helper and an unknown body. It also checks the
current resolver's unsafe URL filtering, managed-avatar precedence and explicit
removal. The older source and sealed installer remain immutable.

Local successful tests do not establish deployment, production latency or live
authority. Those require the updater's fresh preflight, one-shot apply and
independent verification, followed by the new Ready/Production build and real
profile checks. The aggregate source-bound preparation proof is stored outside
the repository to avoid a self-referential hash.
