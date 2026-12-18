# My Area featured management v1

This additive release provides server-only management of explicit, free
administrator TEST visibility from My Area. It adds five private helpers and
three public RPC wrappers to the existing featured authority. The installed
entitlement, audit, reader, token, impression, and revocation implementation
remains unchanged.

The installation creates no grants, offers, administrators, prices, payment
configuration, or Energy movements. It creates no tables and changes no
existing rows. `00_management.sql` is a source module for the guarded release;
it is not a standalone installation command.

## Server boundary

The public wrappers accept only the `service_role` role. Private helpers remain
denied to `anon`, `authenticated`, and `service_role`. The application server
verifies the captured Bearer user before supplying that actor to a wrapper.
Browser-provided actor identifiers do not establish permission.

| RPC | Purpose |
| --- | --- |
| `get_my_featured_management_v1(uuid,uuid,jsonb)` | Bounded current-profile capability and own-offer status |
| `manage_my_featured_test_v1(uuid,uuid,jsonb)` | Explicit grant or revoke with a stable operation ID |
| `get_my_featured_test_operation_v1(uuid,uuid,jsonb)` | Read-only reconciliation of an uncertain command |

Mutations recheck active administrator, current active profile, identity access,
actor and owner account availability, and the selected offer in one transaction.
They use the existing audited TEST grant/revoke operations. Activation requires
a current eligible offer owned by the active profile and explicit start/end
times. Revocation remains available for an owned grant whose offer later becomes
unpublished or otherwise unavailable.

## Guarded baseline

The source base is `f60de21fc14d504c861c144edb7857a81dbe6174`. Its accepted
installed featured catalog is
`3bfb6d5329d898a6fa2b031f553d11dac5ef3efb24745d7b6a5ac482ada322b4`.

The new aggregate baseline has two parts:

1. The complete unchanged featured catalog query from the accepted installation.
2. Exact metadata for the accepted account-lock helper and 26 existing identity,
   source, Auth, and account-state column types needed by management.

The aggregate baseline hash therefore differs from the earlier featured hash.
This is an expanded verification scope. It does not redefine or relax any
existing featured authority. The builder checks the embedded earlier catalog
against the exact accepted installed hash before producing the new contract.

New dependency pins come from
`account-job-write-fence-v1/expected-contract.json` and the accepted
`profile-news-jobs-v1/after-catalog.json`. The builder verifies those source
hashes and compares the real native helper metadata and column types with the
reviewed pins. Unexpected overloads, changed role privileges, or unknown schema
state refuse the release.

`preflight.sql` and `verify.sql` are read-only transactions ending with
`ROLLBACK`. `apply.sql` performs one guarded transaction, checks the exact
before-state, creates the new routines, verifies the complete after-state, and
only then commits. Every phase binds a single run nonce. The accepted installer
requires a separate read-only verification after a write and will not repeat an
uncertain write.

The retained receipt protocol is `selqiro-profile-news-release-v1`. Its legacy
`news_verified` field verifies this release's full featured and management
catalog. No News change is implied by that technical compatibility name.

## Local verification and generation

Run the builder after the management module is finalized:

```sh
node tests/featured-management-release/build-release.mjs
FEATURED_MANAGEMENT_WRITE_PROOF=1 node --test tests/featured-management-release/native.test.mjs
python3 -I -B tests/featured-management-release/package.test.py
```

Native checks use the isolated runtime supported by
`tests/featured-discovery-v1/native-runtime.mjs`. They do not connect to a hosted
database. The retained account/Auth/horse fixture witnesses are explicit: the
production preflight intentionally rejects them. Only local test hashes adapt
those witness definitions. New account-lock helper metadata, existing featured
objects, and canonical crypto dependencies are checked without adaptation.

The native release gate verifies unknown baseline refusal, account-helper
overload and privilege refusal, transactional rollback, unchanged retained
authority and rows, no automatic activation, independent readback, and refusal
of changed browser or privacy authority. Behavioral authorization and concurrent
command checks are in `tests/featured-management/`.

The Mac package is built by `scripts/releases/featured_management/package.py`
after final tests and the immutable single-parent candidate are available. It
reuses the previously accepted journal, source, process, build, database, and
push guards. It changes only seven display strings and the sealed scope settings.
