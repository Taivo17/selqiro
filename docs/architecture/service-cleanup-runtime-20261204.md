# Bounded account cleanup execution

## Accepted observations

The accepted base is 7d9d97a3ad718f232ad017745f399264fa1074cb, tree
97c77eec4728a5e14de6d7cc786cd7e5945ac644. The completed 20:27 Tallinn cause
read sampled the oldest due published ordinary-listing SOURCE per account.
Two samples had all 17 metadata gates true, independent cleanup_state pending
and exact eligibility true. Recorded catalog grants and conservative visibility
facts were positive. claim_execution_proven remained false. A due row is a file
object, not necessarily a distinct listing. The complete result and its exact
54-check acceptance are preserved by hash in the new baseline contract.

The earlier 19:47 charged capacities of 266, 0 and 25 MiB are historical.
This cause read made no capacity-counter calls. Anonymous account indexes are
not mapped to business names; the user identifies Milline Vedu as the identity
under which the failed service was created.

## Confirmed local defect and bounded execution

A strict requirement for more than 55 seconds of the 60-second lease to remain
was also applied to account cleanup. The claim request had a five-second RPC
deadline, while SQL performed another eligibility evaluation before responding.
This could leave a valid lease with at most 55 seconds remaining, which the app
then rejected before attempting the provider step. New targeted tests reproduce
the problematic boundary in the actual cleanup implementation.

The account cleanup pass receives a hard 25-second envelope: 20 seconds for
work and five seconds reserved for the completion record. Its claim operation
is bounded by ten seconds and the remaining work budget. This account path
accepts only a lease with more than 30 seconds remaining. The general cleanup
path retains its stricter 55-second check. The new code does not change SQL,
reservation counters, eligibility conditions or account availability rules.

Deletion remains tied to the exact immutable claim and object binding. A
provider response alone cannot release capacity: deletion and bounded absence
checks must be followed by the corresponding durable completion receipt.
Unknown, timed-out, mismatched or unconfirmed results do not become success.

## Same-request failure report

The server constructs a strict, bounded report from the current service
request. The failure UI can download that report. It does not expose account
IDs, object paths, upload identifiers, credentials, response bodies or arbitrary
error text. Only the reviewed finite stage/result vocabulary and bounded numeric
measurements cross the shared report contract. This is diagnostic evidence for
the attempted request, not permission to replay cleanup or create another service.

## Delivery and remaining acceptance

The first local build compiled and typechecked, then stopped during page-data
collection because the preparation environment lacked synthetic public Supabase
configuration. Its failure proof is retained. The next build used the same
application source with the standard synthetic public configuration and completed.
Both build attempts and their unchanged source-input maps are recorded in the
acceptance evidence. The first map is an exact unchanged subset of the broader
final map; both include all eleven changed production files, and the final map
also pins every application test/fixture in the payload. One successful completed
build is established.

The updater preserves the exact completed 7d9 application journal and c3e8
cause-read journal read-only under their existing locks. Their accepted hashes
and pure validators are fixed. It validates all 2,763 base source entries and
the accepted installed dependency evidence before applying a narrow pinned
payload. New targeted checks, generated-handoff validation and a fresh build
precede the scoped commit/push. No SQL, Supabase credential lookup, Storage
request or cleanup dispatch occurs in the updater. Approved Git operations
retain the user's existing Git credential helper.

Passing synthetic tests and build does not prove hosted cleanup completion.
Acceptance still requires the installed commit, its Ready / Production status,
and one controlled attempt of the same unfinished service. The new request
report can identify a remaining failure stage. Successful publication requires
the selected photos and service to appear in both My Area and the public view.
Intermittent public-image loading and user-observed slowness remain separate
unresolved observations.
