# Private advertising content review

The owner sends only a complete, explicitly saved draft version from
`/v2/my-area/advertising`. `AdvertisingDraftSession.getSavedVersion()` is null
for unsaved edits, unresolved writes, deleted drafts and revoked owners.
The review controller first reads the server's current revision. A stale local
revision cannot be submitted, and the UI offers a deliberate saved-draft reload.
The editor's temporary image fitting and image preparation must be finished.
Both banner and card submissions need an image. Ordinary partial draft saves
retain their existing behavior.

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
or navigation. The review image is downloaded privately, bounded, and checked
against its descriptor's byte length and digest before creating a local blob
URL. That URL is revoked when the version or actor context changes.

An administrator can request changes with a trimmed 10–1000 character explanation,
or approve content without an explanation after the image loads. The correction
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
No external reputation or AI check, public delivery, destination click, paid
order or Energy debit is opened by this feature.

Behavioral verification: `node --test tests/advertising-review/client.test.cjs`.
The existing draft session suite covers unchanged save/discard behavior. These
are Node tests and do not claim a browser or physical-phone visual check.
