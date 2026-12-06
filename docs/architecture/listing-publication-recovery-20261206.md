# Ordinary listing publication recovery — 2026-12-06

## Evidence and scope

Accepted base: `be6a964ef81477993c3270c8572de2186ef78481`, tree
`d68602cae2fdb8f6f114aee326f6b118d3fadcc2`, 2914 source files.
The applied report hash is `4da2283ec6a26084b049cad1c9bc11f2bdb8df063f1aa913dfcc74cb4bd5ab96`.
Its 100 tests, fresh build, exact commit/push and matching user-provided
Ready / Production screenshot are accepted. See the compact applied record.

The user now observes an automatic read followed by a confirmation/identity
failure. A desktop listing nevertheless appeared publicly. A phone attempt
under Garaaz is absent from both public and owner lists and cannot leave the
result-check screen. The user has not cancelled it. The original HTTP response
is unavailable. A later phone screenshot shows the Garaaz name/avatar and accepted
publication rules, with the generic outcome-unknown message. It does not show
the desktop identity-loading error. The retained local probes establish code defects; they do not
establish which defect caused the phone attempt.

This change is source-only. There is no SQL, migration, production query,
Storage action, account mutation, browser-journal clearing, identity change or
automatic cancellation. It leaves the existing server authorization contract.

## Confirmed defects and repair

### The auth wait and publication lock

The request waited for SDK `getSession()` before entering bounded HTTP. An
8-second returning read could finish while its lock callback still waited for
that SDK promise. A later check then collided with the retained lock.
The auth wait now listens to caller abort and has its own 15-second maximum.
Aborted callers settle without dispatching HTTP; late completion or rejection
is consumed. This does not reset or sign out the SDK and cannot cancel the
SDK's underlying internal operation.

Manual status checks now also use the existing bounded result reader. Automatic
return still permits one transient retry within the shared 8-second budget.
Permanent/structural errors and authoritative absent attempts do not trigger
that retry. No polling interval or mutation retry is introduced.

### Definite preparation refusal

The server already exposes three exact `54000` allocator failures on 409:
`publication_open_attempt_limit`, `publication_daily_attempt_limit`, and
`publication_retained_bytes_limit`. They occur before a new attempt is allocated
and the transaction rolls back. The ordinary prepare transport previously
threw away that distinction. Its pre-dispatch journal then led into repeated
absent-status recovery.

Only those complete whitelisted 409 failures are now preserved for
`prepare-with-terms`. The session validates its actor generation, exact current
request journal and lack of dispatched images, then records one finite
`prepareRejected` marker. The current live form can return to editing. A new
request key still requires a new explicit submit. The marker may survive a
reload; it does not persist or reconstruct the original text/files.
`rejectedPreparationRequestKey()` lets the current captured draft safely become
editable; the older method remains an alias. Location expiry keeps its distinct
command recovery.

Legacy uncertain journals receive no invented refusal marker. A status with no
attempt becomes `attempt_not_found`, preserving the journal. Stored journals
lack the complete canonical input and transaction terms, so the client must not
replay prepare using a newly opened form. Missing status is not proof that an
in-flight preparation cannot still commit.

### Context and identity

Explicit current-session context refusal publishes safe error state and notifies
the hook once. The hook advances its read generation, invalidates the exact
session and suspends the captured actor. A later resolution requires explicit
identity verification (or the existing identity/focus events), and cannot revive
old commands. A different actor only sees its own journal/form. A notice about
an earlier actor is shown only when its saved journal exists, and clears when
the original actor becomes current again.

The header now distinguishes identity loading from identity switching failure.
Its 15-second presentation deadline and read/account/generation guards ignore
late replies. A read-only retry cannot choose or change an identity. A failed
read no longer claims the identity list is empty or asks the user to choose one.
This bounds visible waiting, not the underlying identity loader promise.

### Result consistency and cancellation

A complete, actor/key-bound published receipt wins if publication committed
before explicit cancellation, including when `intent_closed` is false. A
non-published cancellation requires authoritative closure. Contradictory
open-plus-closed status or terminal published/deleted snapshots without receipts
are refused. A changed journal while a read/cancel is pending cannot authorize
reset. The existing final-result, exact-request and cross-tab-lock guards stay
in effect.

The server cancellation wrapper seals a missing request key under the same
profile lock as prepare. The retained sealing trigger prevents a delayed prepare
from recreating a confirmed closed request. These are retained source/catalog
evidence; this work has not performed a production cancellation.

### User-facing recovery

Actual status reading uses “Kontrollin avaldamise seisu”. Distinct finite reasons
cover auth, permissions, network/service failures, absent attempt, malformed
response, journal and lock failures, and known capacity limits. Tõrkeinfo exports
only a fixed format marker, allowlisted stage/code and optional integer HTTP
status. It does not expose arbitrary error text, IDs, URLs, input, tokens or
localStorage. Copying is explicit and has visible failure feedback.

## Verification boundaries

The consolidated 13-file Node/TAP gate passed all 189 tests (64 new and 125
retained related regression cases), with zero failures, cancellations, skips or
TODOs and all 2925 source hashes unchanged during execution. Coverage includes transport,
session, hook wiring, header, existing return/publication/draft/location flows,
currency transitions, shared capacity handling and owner-details transport.
Tests use actual local modules with controlled clocks, auth, HTTP and storage.
Component checks render actual ET/EN JSX; they are not browser or mobile tests.
Retained baseline probes reproduce the two relevant failure mechanisms without
calling production. Full Next.js build and manifest/route hashes are recorded
separately. The guarded updater runs its own exact local tests, handoff and fresh
build before commit/push on the user's Mac.

Remaining acceptance: the new updater report, matching Ready / Production,
and the preserved phone/Garaaz attempt on the new version. If that still cannot
resolve, request its finite Tõrkeinfo and phone screenshot/browser name. Do not
claim the phone is repaired from local tests alone.
