# Advertisement review after edits and deletion

## Purpose

An advertiser may change or delete a saved draft, replace the main image, add or
replace a phone image, or remove that phone image while an administrator has an
older review open. These are supported actions. They must not approve changed
content, disclose an obsolete private image, or cause a request to repeat without
a bound.

The December 22 investigation identified repeated `AD_REVIEW_CONFLICT` errors
with SQLSTATE `40001` in the exact-version private review-photo RPC. Supabase
documents a PostgREST transaction-retry failure mode for deliberate application
exceptions using this SQLSTATE. The inspected browser photo loader did not have
an automatic retry timer. It did discard the structured conflict response and
present a generic image failure, leaving the rest of the review visible.

The captured errors and this source-level mechanism justify correcting both
layers. They do not prove that every part of the preceding production CPU incident
had this cause. The deployed PostgREST version and full incident backend history
have not been independently measured by this release.

## Content and authority rules

- A submission binds the exact saved draft revision, selected main and optional
  phone images, text, destination and display choices.
- Unsaved edits are not a new submission. Saving changed content invalidates the
  old review. Sending the new saved version for review remains an explicit action.
- A previous approval never transfers to another draft revision. Approval still
  requires both selected images to load and decode; the phone view uses the main
  image only when no phone image was selected.
- Removing a draft or an image does not preserve a separate historical copy of
  the private creative solely for an obsolete review.
- Every server request still checks the acting account, selected identity and
  current permission. Photo access checks the exact version before and after the
  private Storage read, and still verifies the selected image's bytes and digest.
- Human decisions and provider results retain their exact-version checks. A
  failed or unknown result does not authorize publication. `publishable: false`
  remains unchanged.

## Application conflict semantics

The additive `advertising-review-hardening-v1` database release changes deliberate
advertising `AD_*_CONFLICT` exceptions from `40001` to `PT409`. PostgREST maps the
new application code to HTTP 409 without treating it as a retryable database
serialization failure. The original message, condition, function signature,
locking, return value, owner and grants remain part of the reviewed contract.

Server transports recognize the exact expected application message together with
`PT409`. A genuine or unrecognized database serialization error remains an
unknown outcome; it is not converted into a successful operation or automatically
retried. This applies to draft/media changes, review submission and decisions,
review assistance, and destination checks within the advertisement feature.

The installer applies the database correction before publishing the matching
application commit. During that short rolling-deployment interval, the previous
application may display a generic failure for the new terminal error. It cannot
use the error to bypass the version or permission guard.

## Browser handling

A photo conflict is a terminal result for the opened review version. The UI must
discard its private preview, stop related review work and disable decisions.
It guides the administrator to load the current queue or review explicitly.
A missing or inaccessible review must not keep an old photo behind a generic
retry button. A transient image failure remains distinguishable from a known
obsolete or unauthorized review.

Requests and local image URLs belong to the captured review, version and account
context. Unmounting, changing context, or invalidating the review cancels or
discards obsolete work. A late response cannot restore an image or decision UI.
An interrupted decision still follows the existing readback discipline: an
unknown write is confirmed by reading its exact receipt, never repeated as a new
write. Opening or refreshing a view does not automatically resubmit an ad or start
another provider check.

A same-binding authorization denial can still clear the remaining queue if it
settles immediately after a sibling image conflict. A later conflict cannot
downgrade that denial. Invalidation from an older actor, review or version cannot
retire a newly selected review. A decision already in flight retains its exact
request identity while the private detail is removed.

Hiding the document aborts image reads and revokes their local URLs. A visibility
event alone does not restart them. A newly validated actor and authoritative
detail may load current images again, but a known stale or denied detail stays
blocked until deliberate refresh. This is separate from resubmitting content.

This is not a continuous synchronization subscription. A change made elsewhere
is detected when the current request or explicit refresh checks the server;
the decision's own database guard remains the final authority if the draft
changes after an image was loaded.

## Database release and verification boundary

The previous installed catalog is the exact destination-check release on source
commit `fb7d78a9ca809661063f0ed7e4cf33693ad234c9`. Historical release files and
their checksums remain immutable. The new release checks the baseline and the
allowlisted replacement definitions, applies one bounded transaction, and requires
a separate read-only catalog confirmation before publishing the application.
An ambiguous write is not repeated automatically.

Native PostgreSQL tests use synthetic accounts and loopback connections. Browser
tests use the real review components with synthetic authentication and responses.
They must cover changed/deleted images, stale decisions, account changes, delayed
responses, explicit refresh, and bounded request counts. The current handoff and
release proof record actual test results after execution.
See `docs/continuity/proofs/advertising-review-hardening-20261222/verification.json`
for the final executed gates and their boundaries.

No production connection is terminated by this package, and it does not restart
the project, change compute size, reset query statistics, delete user data, visit
advertiser destinations or alter Vercel secrets. Existing in-flight backend retry
loops, if still present, need a separate diagnosis matched to current log process
IDs. A code correction alone is not evidence that such a loop has stopped.

After installation, confirm the matching Vercel Ready / Production deployment,
exercise an obsolete review with a newly saved draft, and observe a fresh CPU/log
time window. The separate real Google Web Risk configuration and one deliberate
public-URL lookup still require their own functional confirmation.

## Primary references

- [Supabase: custom SQLSTATE 40001 and infinite RPC transaction retries](https://supabase.com/kb/troubleshooting/high-cpu-and-infinite-transaction-retries-when-using-custom-error-codes-in-rpc-functions-77326b)
- [PostgREST: custom errors and HTTP status codes](https://docs.postgrest.org/en/stable/references/errors.html#raise-errors-with-http-status-codes)

Reviewed on December 22, 2026. The Supabase knowledge-base version wording and
upstream release numbering are not used to infer this project's deployed runtime.
