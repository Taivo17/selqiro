# Service retry after accepted 88ad336

The exact completed installation report c98b4b568b2c853a18e79393fd3eaa20786fa8002195b06ed46f2e9b70869cb2,
the 2756-file Git tree and the user's Ready / Production screenshot agree on
88ad336195d1181366da64bf6bb632f312099a3a. Its installer performed one verified
SQL change. Its cleanup_dispatched:false describes that installer, not the
result of the later user request. The user's new ten-photo publication failed.

## Reset state

ServicePublicationSession.change merges partial state. initial() did not
declare recoveryDraft, so reset after a restored draft left the previous
true value in memory. Fields and durable journal could be cleared while
ServiceEditor still rendered the restored-draft notice. A fresh page created
a new session and hid the notice. initial() now explicitly supplies false.

Three new reproductions cover restored missing files, ten cached files and
expired-location recovery. They fail on the original code and pass with the
one-property change. Six cancellation, newer-journal, photo and currency
boundaries also pass. No storage-clearing or server-cancellation bypass is added.

## Bounded provider absence compatibility

The listing reader previously accepted only HTTP 400 JSON with the exact
keys code,error,message,statusCode and values NoSuchKey,not_found,Object not
found,"404". It now also accepts exactly error,message,statusCode with those
same string values, matching the existing profile-media maintenance contract.
Unknown, empty or null code values and extra keys remain errors.

The limit remains 1024 bytes with matching valid declared length when present,
application/json, no encoded/ranged/redirected response and the same deadline.
Authorization errors remain errors. No generic 400 is reclassified.

The real account completion chain was exercised with synthetic responses.
Originally the three-key shape recorded network, confirmed zero completions,
and stopped before terminal cleanup. With this fix both known shapes complete
SOURCE then terminal WEB through their exact SQL completion receipts. Forty
tests cover both positive paths and the response/receipt refusal boundaries.

Provider missing-object responses can also conceal permission failures;
see https://supabase.com/docs/guides/storage/debugging/error-codes . They do
not grant deletion authority or prove physical deletion by themselves. The
unchanged SQL claim, exact accepted DELETE, fresh exact GET and durable bound
SQL completion receipt remain necessary. Eligibility, locks, reservations,
authority and absence predicates are unchanged. Shared public/verification
callers treat null as unavailable or pending, never as permission to write.

The actual live HTTP body is unknown. A stored network error is too coarse
to establish this specific parsing omission as the production cause.

## Full current reservation snapshot

Every new photo reserves 25 MiB SOURCE plus 4 MiB WEB. Ten therefore reserve 290 MiB
under a 300 MiB pending limit. Existing charged work must total at most 10 MiB.
The older account1 subtotal 266 MiB reported selected cleanup classes, not the
entire account counter. New attempts and completed work can change that state.

The separate selqiro-teenuse-mahu-seis-20261204 package observes one fresh
repeatable-read READ ONLY transaction ending in ROLLBACK. It compares the
real full counter with all ordered accounting branches and groups current
cleanup eligibility, queue outcomes, metadata/lineage facts and RPC rights.
It pins 44 current relevant functions and scopes the same three approved
accounts. It returns anonymous summaries, not object IDs, paths or titles.

Retained lease/deletion counters are snapshot comparisons, not complete
history. Zero does not prove no attempted cleanup. Neither this query nor
the application updater invokes provider cleanup. Unsupported charged classes
or missing historical proofs require a separate evidence-based decision;
the current changes do not weaken predicates or zero the ledger.

## Verification and limits

49 targeted application cases passed. One combined Next 16.4.6 build passed
with the exact accepted active baseline and these replacements; all nine
required routes exist and inputs remained unchanged. No dependency install
or production credential was used. Six new native PostgreSQL query cases,
nine pure validator methods and thirteen offline runner tests check the new
diagnostic, not the live account. Prior suites and SQL installation were not rerun.

The anonymous live public services observation loaded the first six images
and three Puksiirabi gallery images. It did not measure end-to-end speed or
establish that intermittent failures have stopped. The new source still
needs its Mac installation, matching production deployment and real user
acceptance; synthetic results do not prove ten-photo publication.
