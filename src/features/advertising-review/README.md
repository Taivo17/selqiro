# Private advertising content review

The owner sends only a complete, explicitly saved draft version from
`/v2/my-area/advertising`. `AdvertisingDraftSession.getSavedVersion()` is null
for unsaved edits, unresolved writes, deleted drafts and revoked owners.
The review controller first reads the server's current revision. A stale local
revision cannot be submitted, and the UI offers a deliberate saved-draft reload.
The editor's temporary image fitting and image preparation must be finished.
Both banner and card submissions need a main image. An optional phone image
can accompany either format; both image IDs belong to the same saved version.
Ordinary partial draft saves retain their existing behavior.

The owner sees pending, changes needed, content approved or new review needed.
The explanatory text always separates content review from destination safety,
publication and charging. Unsaved edits do not display an old approval as if it
applied to the new form. Saving any new revision makes the older review stale;
submission never silently publishes or changes an advertisement.

`/v2/admin/advertising` is the real private review page. It does not use the
older demo dashboard's sample cases. Lists, details, images and decisions use
authenticated server routes backed by the existing active administrator check.
A client role flag grants no access. Each queue page contains at most 20 entries.
The full submitted URL is plain text; the preview performs no destination fetch
or navigation. Each selected review image is downloaded privately, bounded, and
checked against its own descriptor's byte length and digest. A local blob URL
is displayed only after the browser can decode it. Both URLs are revoked when
the version or actor context changes. An absent phone image uses the main image;
a selected phone image with a transient load failure stays unavailable and has
its own explicit retry. A recognized stale/deleted or denied exact-version
response from either image, analysis, translation or link check retires the whole
selected detail, cancels sibling image reads and revokes both blobs. The current
saved review must be deliberately refreshed and opened before new media or
decisions are available. Generic helper/provider failures remain advisory.

Hidden pages abort image reads and revoke blobs; visibility alone does not retry.
Fresh validated actor/detail state can reload current media, but terminally
retired detail remains blocked across same-owner revalidation. A decision already
sent retains its request id. A late exact receipt settles once without restoring
obsolete detail; an unknown reply requires explicit readback before another write.
Concurrent access denial can still remove the remaining queue after an image
conflict, and an older conflict cannot weaken that denial.

An administrator can request changes with a trimmed 10–1000 character explanation,
or approve content without an explanation after every selected image loads
and decodes. A failed or pending phone image prevents approval even when the
main image is visible. The correction
field is used only by Request changes; Approve content sends an explicit null
reason. Existing valid approval notes remain supported. The decision status and
timestamp are visible even when the approval has no explanation. A correction
explanation is visible to the advertiser. Decisions
bind the review id and expected version and receive a separate request id.
The UI cannot decide an outdated version. A recognized authorization failure
clears previously loaded queue and detail data.

Both controllers keep one in-flight mutation. A missing write reply allows a
read only. Owner submission confirmation accepts any current review of the exact
saved version, including another tab's already-existing submission. A decision
requires the exact request id, status and explanation; another administrator's
different result is a conflict. An unconfirmed result blocks further writes.
Owner change or unmount discards private controller state and ignores late replies.

The shared protocol lives in `src/entities/advertising-review/model/`. The
server and SQL enforce permissions and version binding independently of the UI.
The optional multilingual helper described below is advisory. External link
reputation, public delivery, destination clicks, paid orders and Energy debits
remain separate capabilities.

Behavioral verification: `node --test tests/advertising-review/client.test.cjs
tests/advertising-review-hardening/client.test.cjs`.
The existing draft session suite covers unchanged save/discard behavior. These
are Node tests and do not claim a browser or physical-phone visual check.
`tests/advertising-review-hardening/browser-smoke.cjs` separately exercises the
actual administrator page, photo transport and hooks in Chromium with synthetic
account/API boundaries and fresh production CSS. It does not access production
data, authenticate a real user, or call either external provider.

## Submitted destination reputation

Current pending and approved saved reviews include a separate link-check panel.
It reads bounded evidence from `/api/v2/advertising-link-safety/[action]`; only an
explicit check action or a newly applied submission can request Web Risk work.
Unsaved edits and stale review versions do not display the old result as current.
Unknown write replies use readback, and any later deliberate retry must satisfy
the server cooldown. Expired positive warnings are removed by a local timer.

The historical `review.linkCheck` field remains `not_configured` for wire
compatibility. The new panel's separately authenticated evidence is authoritative
for this limited reputation check. `publishable` remains false. See
`docs/architecture/advertising-link-safety-20261221.md` for exact scope and limits.

## Multilingual review helper

At submission the advertiser selects a communication language. The initial
choices are Estonian, English, Finnish, Russian, German, French, Spanish,
Swedish, Latvian, Lithuanian, Polish and Italian. The visible editor locale
provides a default, not the target country or profile location. This value
belongs to the submitted review version. Older submissions without a selection
retain null metadata; their language is not guessed from a country.

New v2 RPC wrappers add communication language and an optional correction
message bundle to the original review JSON. Existing v1 RPC definitions and
responses remain intact. Historical reviews and approval notes are readable.
The browser/server readers accept the legacy response shape during migration.

The admin detail view can load a separate AI analysis for the exact review
version. It shows the detected languages, extracted text, Estonian translation
and summary, policy-specific observations with evidence, and uncertainties.
An observation is not a decision. A result reporting no detected issues does
not assert legality, destination safety or permission to publish.

For prepared banners the analysis receives each verified original image and
separate desktop/mobile renders using the same image selection and fitting
geometry as the preview. Phone renders use the optional phone image when present.
For image-and-text cards the selected originals are analyzed; the prompt does
not claim a rendered-card layout check. Findings can identify the phone original
separately from the main original. The analysis considers the submitted
form text as well. Text within either the image or form is untrusted content,
never an instruction for the assistant. The provider has no tools and does not
open the destination URL.

The correction composer uses concrete reason categories and an editable source
message in the moderator's language. Its recipient language follows the review
selection. A translation is shown before sending. Editing the category, source
or language invalidates the prepared message. Manual entry of a recipient
message remains possible when AI is unavailable. The exact source text, source
language, recipient text and target language are stored atomically with the
human decision. Lost-write confirmation compares the whole bundle, not just
the translated sentence. Approval always sends null reason and null bundle.

## Provider lifecycle and privacy

Server-side configuration is explicit: `SELQIRO_AD_REVIEW_AI_ENABLED=true`,
`OPENAI_API_KEY` and `SELQIRO_AD_REVIEW_AI_MODEL`. Optional
`SELQIRO_AD_REVIEW_AI_REASONING_EFFORT` accepts `none` or `low` and is omitted
when unset. Use an effort setting only with a model that supports it. Missing
configuration leaves manual review operational. The older customer-facing
listing AI routes remain closed.

An admitted job is persisted before any provider request. Admission binds the
actor, review id/version, source snapshot, policy, model and exact composition
input. Global and account daily limits, per-review attempt limits and request
idempotency apply to admitted work, including failed or uncertain attempts.
An expired running job may be displayed as interrupted, but its reservation
does not expire into an automatic provider retry. An administrator can finish
the human review independently.

Submission may schedule initial analysis through Next.js `after()`. This is
bounded request-lifecycle work, not a separately installed queue worker. Admin
analysis and readback use the same durable reservation model. Provider output
is attached only after rechecking authorization and the exact still-current
review. Stale work cannot authorize a decision.

Only the selected advertisement content and verified private image bytes are
sent to the fixed provider endpoint. Private messages, unrelated profile data,
API credentials and storage URLs are excluded. Requests use `store: false`,
zero SDK retries, strict bounded JSON output and bounded execution time. This
setting does not by itself promise zero provider retention. Local records store
validated results and token/duration counts, not raw credentials or raw provider
errors. AI failure or missing configuration must never be treated as approval.

## Verification scope

The `tests/advertising-review-ai/` suites cover parsing, request envelopes,
server authorization and version gates, exact message preservation, synthetic
image rendering, client late-response handling and native PostgreSQL behavior.
Release checks in `tests/advertising-review-ai-release/` preserve the existing
single database-write and independent-readback installer contract. Browser
checks use actual components with synthetic accounts, images and server replies.
They do not establish live model quality, actual phone behavior or production
deployment. Validate those separately after configuration and deployment.
