# Legacy V1 browser-access retirement

Prepared against application commit `d80f92e7c698dc13eca9a5d7afe7e1577e2fbfa0`.
This release closes known legacy messaging and direct image-write paths while
preserving the managed V2 contracts. It does not erase test data or claim that
all older-named public RPCs can be removed.

## Exact boundary

| Surface | Change | V2 dependency preserved |
| --- | --- | --- |
| `public.messages`, `public.conversations`, `public.conversation_participants` | Revoke PUBLIC/anon/authenticated table and column privileges; add one restrictive browser-deny ALL policy to each table | Contact/message SECURITY DEFINER writers and final publication snapshot updates retain their own grants and policies |
| `storage.objects`, bucket `messages` | Restrictive browser-deny ALL policy | Privileged compatibility reads remain available to the server |
| `storage.buckets`, IDs `messages` and `message-attachments-v2` | One restrictive ALL policy protects both bucket metadata rows from browser reads/writes, renames, deletion and recreation | Storage service role keeps its independent administrative access |
| `storage.objects`, buckets `identity-media` and `listing-images` | Three restrictive INSERT/UPDATE/DELETE policies prevent direct browser writes | Existing public reads and privileged managed image writers remain; V2 profile media still uses `identity-media` |
| `archive_conversation_if_all_deleted(bigint)`, `restore_conversation_for_participants(bigint)` | Revoke PUBLIC/anon/authenticated EXECUTE only after exact known body/owner/config checks | These are dormant legacy helpers; current managed messaging wrappers are preserved |

There are **eight new policies**: three public-table policies, four Storage
object policies and one Storage bucket metadata policy. They compose with
existing permissive ALL policies. Column-level grants and inherited grants are
explicitly checked, so a table-level REVOKE alone is not treated as sufficient.

The protected V2 message bucket already has the restrictive
`message_attachments_v2_server_only` object policy. The guard requires its exact
known definition and requires the bucket to remain private with a 2,000,000-byte
limit and `image/webp` MIME allowlist.

The SQL does not mutate any Storage bucket/object records. It performs catalog
and permission changes only. `service-images` and `product-showcase-images`
continue to support their current V2 browser-upload paths. Direct
`profiles.language` access is preserved. No broad `_v1` function-name removal
is performed: many such functions are active V2 contracts.

## Supported execution sequence

1. Run the updater's local source, test and build guards.
2. Through the supported Storage API, verify the `messages` bucket and set
   `public=false` if needed. Perform independent API readback. This is a separate
   operation with its own durable intent and unknown-outcome handling.
3. Only after that API readback, obtain the **first authoritative SQL preflight**.
   A public legacy bucket is rejected by SQL; SQL never attempts to repair it.
4. Obtain a fresh preapply receipt and require exact equality of the full target
   fingerprint and the stable authority fingerprint with the first before
   receipt. Bind both fingerprints and a fresh nonce into `apply.sql`.
5. Run the SQL transaction once. It locks the five affected relations, checks
   the pinned prerequisites, compares the full catalog to the bound before
   fingerprint, applies the narrow ACL/policy changes and checks the resulting
   closure. A success receipt is emitted only after COMMIT.
6. Perform independent `verify.sql` readback. When an apply receipt is available,
   its target fingerprint must match the verify target. For a lost apply reply,
   use guarded after-state verification plus the original immutable authority;
   never resubmit a potentially committed write.

If the API privacy operation succeeds but the SQL guard refuses, the bucket may
already be private while the database retirement is not installed. That is a
partial outcome to report explicitly; it is not permission to publish the
frontend or to bypass the SQL guard. Unknown/partial SQL installations stop.

Storage public URL changes can take time to reach caches. Previously issued
signed URLs can remain usable until expiry, and files already downloaded or
cached outside the application cannot be recalled by these changes.

## Preconditions and preservation evidence

`contract.json` pins fourteen active managed messaging/contact functions to
accepted repository evidence. Every function has an exact body hash, owner,
SECURITY DEFINER flag and configuration; nine also have an accepted complete
function-definition hash. Their effective authenticated execution must remain
available and anonymous execution must remain unavailable. Two specific legacy
helpers have their own exact preconditions. The already-retired
`save_my_active_identity_profile(text,text,text,text,text,text)` must remain
inaccessible to browser roles.

The contact writer must be NOLOGIN, NOSUPERUSER, NOBYPASSRLS and independent of
browser-role membership. The same role-shape checks apply to the existing final
publication writer. Browser roles may not own or inherit ownership of affected
tables. Table RLS must be enabled. Existing managed table/column grants must be
present before and after the change.

`execution-prerequisite.sql` verifies fresh PostgreSQL execution authority for
both `storage.objects` and `storage.buckets`. The installer must own/inherit the
table owner or have genuine provider-registered `supautils.policy_grants`
authority for the exact table. An arbitrary custom setting of that name does
not qualify. No role escalation or policy-manager unlock is attempted. These
read-only checks establish the available catalog authority; the actual LOCK and
CREATE POLICY commands inside the bounded transaction remain the final
enforcement point for provider-specific permission behavior. If that enforcement
refuses a command, SQL rolls back rather than changing privileges to proceed.
The installer is not required to be a PostgreSQL superuser. The local fixture
checks both ordinary superuser execution and rejection under a separate
non-superuser installer with a forged, unregistered delegation setting; it does
not emulate Supabase's registered policy-management extension.

`inventory-query.sql` covers all non-system schemas, relations, columns, ACLs,
policies, constraints, triggers, rewrite rules and functions; role attributes,
role memberships, role settings and default ACLs; and Storage bucket
configuration. Function bodies, role/function settings and complete bucket rows
are hashed instead of exporting their potentially sensitive values. No account,
message, listing or Storage object rows are queried.

The raw catalog fingerprint detects any covered metadata drift between before,
preapply and the locked transaction. The stable authority fingerprint omits
only the exact eight new policies, the targeted browser ACLs on the three
public tables, and browser-derived EXECUTE access on the two retired helpers.
All bucket metadata remains part of immutable authority. Other function bodies,
owners, settings, grants and existing policies must remain unchanged across the
transaction and readback.

This proves preservation of the reviewed permission boundary, not the health
of every unrelated function in a previously unknown live database. The
metadata inventory includes residual legacy RPCs for subsequent review. It does
not automatically authorize revoking them.

## Receipt protocol

`sql_contract.py` accepts one JSON result in an envelope of at most 8 KiB, with
exactly fourteen keys and strict booleans, lowercase SHA256 fingerprints and a
32-character lowercase nonce. Missing/extra/duplicate keys, an unknown stage,
unknown state or false health/authority claims are rejected.

Each generated authoritative template contains exactly one
`__SELQIRO_QUERY_NONCE__`. Apply also contains exactly one
`__SELQIRO_AUTHORITY_FINGERPRINT__` and one `__SELQIRO_TARGET_FINGERPRINT__`.
An unbound nonce fails before any write. The target fingerprint is calculated
from the fresh live catalog; no previously unobserved live hash is invented.
The base fingerprint seals the reviewed source templates and contract.

The retained `read_only:true` field describes **the receipt SELECT**, including
the SELECT emitted after COMMIT for apply. It does not claim that apply made no
changes. `apply_committed:true` is valid only for the apply stage. Preflight and
verify run in `BEGIN READ ONLY` transactions. The apply receipt is prepared in
session state, but it is never returned before COMMIT; temporary fingerprint
tables are dropped at COMMIT.

## Local verification and limits

- `tests/legacy-v1-retirement-sql.mjs` executes the generated retirement SQL on
  isolated PGlite 0.3.14/PostgreSQL. It exercises actual ACL and restrictive RLS
  semantics, including broad permissive policies, column grants, role
  inheritance, bucket ID/flag mutations, cross-bucket renames and atomic
  rejection of catalog drift.
- Managed wrapper bodies in that fixture are intentionally synthetic. Their
  owner/configuration and privilege boundaries are exercised; the test does
  not replay complete historical V2 business logic or a hosted Storage API.
  The real managed function definitions are left unchanged and are checked
  against accepted source pins during live preflight.
- `tests/legacy-v1-retirement-contract.py` checks strict receipt parsing, nonce
  and fingerprint binding, stage/commit semantics, metadata-only scope and the
  generated source seal.
- Proof files under `proof/` include exact hashes of all executable release
  sources and both test files. Modifying any of those files invalidates the
  proof until tests run again.

The Storage object/bucket policies close direct browser HTTP row CRUD access.
They do not purport to isolate a role granted arbitrary SQL execution; for
example Storage-wide TRUNCATE privileges are inventoried but not broadened into
this release's change scope. The three public-table revocations do include
TRUNCATE. Privileged service-role operations remain intentionally available.
No production SQL, production content reads, uploads, downloads or erasure were
performed while preparing this release.
