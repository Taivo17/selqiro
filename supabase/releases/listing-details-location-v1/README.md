# Listing additional details and location — additive owner edit

This release adds an independently saved additional-details/location card for ordinary published listings. The accepted source is `8ff620783c73a57d48eb9631282a2d00c140b605`. The existing basic-information/price compare-and-swap contract and publication, image and profile-location contracts remain in place.

## Installed scope

`changes.sql` contains **five `CREATE FUNCTION` declarations**, ownership/ACL statements and no existing-function replacement, table alteration, backfill or user-row update. Installation itself does not move a listing or publish content.

| Function | Contract |
| --- | --- |
| `public.get_my_listing_details_v1(text,uuid,uuid)` | Owner read bound to listing, expected active identity and authenticated actor. |
| `public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb)` | One atomic changed-field patch and optional confirmed-location change, with a fresh request key and the full raw-row baseline. |
| `offer_location_private.lock_listing_details_v1(text,uuid,uuid,boolean)` | Retained account/profile/identity checks followed by publication and listing locks. |
| `offer_location_private.listing_details_snapshot_v1(public.listings)` | Editable projection and SHA-256 baseline over complete retained details, seven attribute columns, category and location/binding values. |
| `offer_location_private.apply_listing_detail_changes_v1(public.listings,jsonb)` | Category-bounded changed-key patch; preserves all other raw values. |

All five functions are owned by `postgres`, use a fixed `pg_catalog` search path and run as definers. Only the two public RPCs grant execution to `authenticated`. `PUBLIC`, `anon` and `service_role` receive no execution grant; application roles receive no execution grant on the three private helpers.

The browser and server accept a location suggestion proof for the current actor, identity and listing offer kind. The server verifies that proof and prepares a private selection ticket. SQL binds the selected point to the current listing and baseline, checks ticket ownership/expiry, writes the detail/location change, attaches a new command binding and consumes the ticket in one transaction. Raw browser coordinates are not accepted by the save RPC. Existing publication request keys cannot be reused for an edit. Profile location and immutable publication evidence are not rewritten.

The owner field registry is shared with creation. Unchanged strings, native JSON `0`/`false`, nulls, unknown keys and nested historical JSON remain intact. Clearing a known attribute also removes its same-key legacy JSON fallback. The two intentionally nonpublic creation fields, `certification_documents` and `online_account_included`, remain owner-editable without widening the existing public projection. The public UI now renders all projected detail rows when expanded; its former twelve-row cap is removed.

A lost or conflicting save response requires read-only review and explicit replacement of the local draft. There is no automatic save retry or silent rebase. Only the two new owner detail actions use the explicit bounded 512 KiB response profile, allowing complete legal Unicode fields; other publication/basic-edit responses retain their 64 KiB ceiling.

## Exact prerequisites and receipts

`expected-contract.json` is the authoritative pin set. The composite baseline includes the accepted offer-location baseline, its complete installed contract, and three additional retained functions plus twelve listing-column shapes. The retained offer query excludes only this release's three new private function names; the new five-function catalogue is checked separately.

| Pin | SHA-256 |
| --- | --- |
| Composite baseline | `48d07f09b567cc5b3867632b7a2ce7c0c041e247772191ca7950c23c0342f018` |
| `changes.sql` | `2d83829f138ed757420cb5623954815a05b6d700b2e5eb27ceb552fc24fb186e` |
| Installed five-function contract | `82f7e40dbad2c7c706654cb7b571f9aedd31bbd1d197bd153a3a0eeb7d8ac255` |
| Additional retained dependencies | `18179a4cf7dc321403d70f1cd1eee444fa874268ea32a1f07f383f93f17b2f1d` |

Catalogue captures must run in a transaction with `SET LOCAL search_path=pg_catalog`, `SET LOCAL timezone='UTC'` and `SET LOCAL jit=off`, matching the wrappers. PostgreSQL type qualification in function signatures/definitions depends on this context. An earlier capture with the default search path is not a release pin. The retained writer grants are part of the dependency contract: `lock_my_listing_basics_v1` remains executable by `selqiro_listing_price_writer_v1`, and `listing_basics_search_text_v1` by `selqiro_listing_final_writer_v1`.

The execution prerequisite requires PostgreSQL **17.6**, current role `postgres`, and creation authority in both target schemas. Each wrapper checks exact metadata, bounded timeouts and the prerequisite baseline:

1. `preflight.sql` is read-only. It recognizes complete absence or the exact installed contract and refuses partial installation or drift.
2. `apply.sql` permits exactly one mutation transaction from absence. It creates the five functions, applies ACLs, requests PostgREST schema reload and verifies both retained and new contracts before **COMMIT**. Only a separate read-only transaction after that commit emits the `applied` receipt.
3. `verify.sql` independently returns the exact `after` receipt. `sql_contract.py` accepts one bounded JSON result with exact stage and pins, rejecting duplicate/extra fields.

Use the guarded wrappers for installation, not `changes.sql` alone. An ambiguous apply result is not proof of rollback: inspect through the independent read-only verification and do not replay apply. A second apply refuses even an exact installation. The SQL files export catalogue metadata and a pinned receipt, not user rows or credentials.

## Verification and its boundary

The final preparation ran **43 Node tests**, **12 native PostgreSQL behavior cases** and **12 native release-wrapper cases**. These are isolated preparation results, not evidence that the hosted database or production application was changed.

The behavior fixture uses exact retained SQL declarations with synthetic accounts/location metadata and real retained zero-image publication. It covers all seventeen car fields, private-field exclusions, raw-value preservation, location/ticket atomicity, ownership/account rejection, request-key reuse, legacy records and two independently connected contending writers. Both writers were observed waiting for locks; exactly one committed and the other received the stale-baseline conflict. No Storage or provider IO was performed.

The smaller native reference fixture intentionally omits parts of the hosted schema. The **unchanged shipped hosted-baseline guard rejects it**. Positive wrapper transaction/ACL/receipt tests replace only that baseline projection **in memory**; the files shipped for installation remain unchanged and retain the full guard. Those tests prove rollback on wrong after-contract, exact ACL detection, absence/partial/existing states, one apply and post-COMMIT acknowledgement recovery. They do not prove that the hosted prerequisites currently match.

Preparation evidence: `checks/sql-capture-v2/capture-proof.json` and `native-report.json` contain the final contextual catalogue/wrapper evidence; `listing-native/behavior-2/results.json` and its manifest contain the behavior evidence. These files live in the preparation bundle outside the source checkout.

## Reproduce locally

From the repository root, using the installed dependency tree:

```bash
node --require ./tests/offer-location-v1/server-only-test-marker.cjs --test tests/listing-details-location-v1/client.test.cjs tests/listing-details-location-v1/server.test.cjs tests/listing-details-location-v1/transport.test.cjs
```

For native tests, use a fresh disposable PostgreSQL 17.6 cluster for each suite. Set `PG17_BIN` to its binary directory and export `SELQIRO_TEST_RUNTIME` as a Node runtime directory containing `node_modules/pg`. Run the following as a shell script so its exit trap stops the cluster; keep startup, tests and shutdown in one process environment:

```bash
set -eu
DETAILS_RUN="$(mktemp -d "${TMPDIR:-/tmp}/selqiro-details-test.XXXXXX")"
export SELQIRO_LISTING_DETAILS_TEST_DATA="$DETAILS_RUN/data"
export SELQIRO_LISTING_DETAILS_TEST_PORT=57461
export SELQIRO_PGLITE_MODULE="file://$(pwd)/tests/listing-details-location-v1/native-backend.mjs"
export SELQIRO_LISTING_DETAILS_OUTPUT="$DETAILS_RUN/results.json"
"$PG17_BIN/initdb" -D "$SELQIRO_LISTING_DETAILS_TEST_DATA" -U postgres -A trust --no-locale --encoding=UTF8
"$PG17_BIN/pg_ctl" -D "$SELQIRO_LISTING_DETAILS_TEST_DATA" -l "$DETAILS_RUN/postgres.log" -o "-p $SELQIRO_LISTING_DETAILS_TEST_PORT -c listen_addresses=127.0.0.1 -c unix_socket_directories=''" -w start
trap '"$PG17_BIN/pg_ctl" -D "$SELQIRO_LISTING_DETAILS_TEST_DATA" -m fast -w stop' EXIT
node --input-type=module <<'JS'
import {createRequire} from 'node:module';
const require = createRequire(process.env.SELQIRO_TEST_RUNTIME + '/package.json');
const {Client} = require('pg');
const db = new Client({host: '127.0.0.1', port: Number(process.env.SELQIRO_LISTING_DETAILS_TEST_PORT), user: 'postgres', database: 'postgres'});
await db.connect();
await db.query('CREATE DATABASE selqiro_listing_details_fixture');
await db.end();
JS
node tests/listing-details-location-v1/database.test.mjs
```

For the wrapper suite, create another fresh cluster/database with the same setup, then replace the last command with:

```bash
node --input-type=module -e "const fixture = await import('./tests/listing-details-location-v1/fixture.mjs'); await fixture.db.close();"
node tests/listing-details-location-v1/release-native.mjs "$DETAILS_RUN/wrapper-results.json"
```

`build_release.py --queries-only` prepares catalogue queries without connecting anywhere. After separately audited contextual captures, `build_release.py DEPENDENCY_CAPTURE NEW_CATALOG_CAPTURE` regenerates wrappers and pin files. Regeneration is a preparation operation and cannot establish hosted compatibility or installation success.
