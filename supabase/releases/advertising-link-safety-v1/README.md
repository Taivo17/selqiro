# Private advertisement destination lookup

This additive release stores Google Web Risk Lookup evidence for the exact saved
advertisement destination. It does not retrieve the destination, follow redirects,
change an advertisement review decision, publish an advertisement or start a paid
campaign. Provider configuration is a separate server setting.

## Stable binding and access

Three service-only RPCs authorize the selected active owner or active administrator
again inside PostgreSQL. There are no browser table grants, public results, or
Storage changes. Read and claim require the current review version. A job binds the
review ID, draft revision, immutable snapshot digest, raw saved destination digest,
policy, selected actor and request ID. The destination comes from the saved draft;
the client cannot provide another URL or choose administrator authority.

Finish authenticates again and compares its expected version with the job's claim
version. Manual approval alone does not change the creative snapshot, so a response
may finish after approval. An edited draft, replacement review or needs-changes
decision yields stale evidence without a current result.

## Admission, retries and cache

- Every new Lookup reservation counts, including failed, stale and unknown work:
  20 per actor and 500 globally per UTC day.
- A URL/policy may have only one running reservation. New work has a minimum
  60-second URL cooldown. Separate bookkeeping limits bound cache reservations to
  100 per actor and 2,000 globally per UTC day.
- Provider failures share a persistent exponential backoff from one minute to one
  hour, respecting a bounded Retry-After. A newer failure cannot be erased by an
  older successful request. Invalid URL and pre-request context interruption do
  not change shared provider backoff.
- A read never schedules work. An unfinished reservation projects as unknown
  after 60 seconds. Only a fresh explicit request may retire it and create another
  reservation after the uncertainty interval and all current admission checks.
- Exact request replays cannot start another provider call. Exact finish replays
  return stored evidence; changing the finish payload is a conflict.
- Positive matches are reused for the same exact saved URL digest and policy
  until the provider's exact expiry, with a new binding for the requesting review.
  Valid positive evidence received after a review becomes stale stays private and
  can populate that new binding; the stale review never displays it as a result.
  No-match results are reused only for the identical saved snapshot for one hour.
  This hour is our freshness policy, not a Google certificate of safety.
- Historical expired results remain readable, but consumers must not display an
  active risk warning or a current no-match conclusion after `expiresAt`.

`retryAt` is server admission information. A completed or stale job has no retry
timestamp. An inconclusive job never grants approval or permission to publish.

## Guarded installation

The baseline is the exact accepted optional-phone-image catalog plus verified
absence of the new namespace and matching public functions. `preflight.sql` and
`verify.sql` are read-only. `apply.sql` takes retained release locks, checks the exact
baseline, applies only the new schema, tables and RPCs, verifies the exact result,
and commits before its acknowledgment. A separate connection must verify the
installed catalog. Historical release files and all their checksums remain pinned.

The native fixture uses PostgreSQL 17.6 with synthetic identities and loopback
connections only. It never uses hosted credentials, accesses an advertiser URL,
or calls a threat provider. The catalog guard checks metadata and permissions;
runtime admission also fails closed if its singleton provider-state row is absent.
