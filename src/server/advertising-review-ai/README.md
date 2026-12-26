# Internal advertisement review assistance

This module adds optional AI assistance to the existing private, version-bound
advertisement review. It does not approve an advertisement, send a moderation
decision, publish it, visit its destination, purchase delivery, or spend customer
Energy. The existing human decision RPC remains the only decision path.

## Runtime activation

The provider is unavailable unless all three server-only settings are valid:

| Setting | Meaning |
| --- | --- |
| `SELQIRO_AD_REVIEW_AI_ENABLED=true` | Explicitly enables the internal assistant. |
| `OPENAI_API_KEY` | Server credential. Never use a `NEXT_PUBLIC` key. |
| `SELQIRO_AD_REVIEW_AI_MODEL` | An explicit `gpt-*` model that supports images, Responses, and strict structured output. |
| `SELQIRO_AD_REVIEW_AI_REASONING_EFFORT` | Optional `none` or `low`; omitted when unset. Configure only when the chosen model supports it. |

There is no hardcoded model, alternative provider, configurable proxy endpoint,
or fallback to the closed customer-facing listing AI routes. A malformed setting
also leaves the provider unavailable. Missing configuration produces
`configured:false` for authorized review reads; ordinary human review works.

The SDK uses the fixed `https://api.openai.com/v1` endpoint, `store:false`, no
tools, no conversation identifier, no previous response, no background generation,
zero SDK retries, a 28-second provider timeout and at most 4,096 output tokens.
Provider refusal, output truncation and schema failures are displayed as failed
assistance. They never become a positive moderation decision.

Use the model's current official documentation when selecting a model and effort.
This release's synthetic tests do not establish that a real API key is funded,
that a particular deployment has provider access, or that a model meets an
advertiser's translation-quality requirements. `store:false` is a request-level
setting, not a claim of contractual zero retention by the provider.

## Public routes and authority

`POST /api/v2/advertising-review-ai/[action]` exposes only these actions:

| Action | Input beyond the authenticated actor | Result |
| --- | --- | --- |
| `read` | `reviewId`, `expectedVersion` | Configuration state and the current analysis/composition jobs. |
| `analyze` | The same binding plus `requestId` | Reserves work, runs one bounded analysis when admitted, then reads it back. |
| `compose` | The same binding and request ID, reason category, editable source text/language, chosen recipient language | A draft translation for the human reviewer to inspect. |

Every public action is administrator-only. The handler requires POST, exact
application origin/host, bearer authentication, an exact bounded JSON shape and
a 55-second request deadline. The server verifies the expected user; the
service-only database RPC independently checks the active account, selected
identity, administrator membership and exact current review. A browser cannot
choose `actorMode`, supply a Storage path, provide its own snapshot or grant a
review decision. Responses are private and non-cacheable.

The existing review API now calls additive v2 wrappers. These preserve the old
v1 routines and JSON while adding communication-language and reason-bundle
metadata to new clients. Private media still goes through the existing v1
photo-binding RPCs, extended by the optional-phone-image release to accept either
exact submitted photo role. Their before/after authorization, object-path
derivation, exact byte length and SHA-256 integrity checks remain in use. A second
image requires its own bound read; it cannot select an unrelated private asset.

## Communication and moderation reasons

New submissions can choose Estonian, English, Finnish, Russian, German, French,
Spanish, Swedish, Latvian, Lithuanian, Polish or Italian. The selected language
belongs to that submitted revision. Legacy reviews have `null`; neither target
country nor company name is used to infer a recipient language.

The source explanation is editable Estonian or English text. Choosing a reason
category with an empty source selects a deterministic template in that source
language. The `other` category requires actual reviewer text. The provider may
translate the resolved source but may not change it, its language, category or
target language. Same-language composition copies the source directly and makes
no provider request. Composition still receives a bounded job reservation.

A decision can preserve this exact bundle:

```ts
{
  sourceText: string;
  sourceLanguage: AdReviewLanguage;
  translatedText: string;
  targetLanguage: AdReviewLanguage;
}
```

Both texts are trimmed, bounded to 10–1,000 UTF-16 code units and checked for
control characters. The recipient-facing `reason` must equal `translatedText`.
For a review with a selected communication language, `targetLanguage` must match
it. A manually authored translation is valid; there is no AI-provenance gate.
Approval requires no explanation and sends a null bundle. Old bounded approval
notes remain readable for compatibility.

The frontend must invalidate a composed translation whenever its source,
category, source language, target language or review version changes. Only a
human decision sends the final text. AI composition itself sends no notification
and changes no review status.

## Analysis inputs and output

The server selects the creative for both automatic and manual analysis.
The admin response and the AI input use the same format rules.

| Saved format | Text for the reviewer and analysis |
| --- | --- |
| Banner | The artwork carries the visible message. The headline field supplies a separately labelled screen-reader description (`imageDescription`). The saved card description stays in the owner's draft. |
| Image and text, including legacy v2 cards | The headline and short description are displayed copy. |

The browser receives an empty inactive description in the banner detail.
The saved record stays intact for switching formats and for the complete
before/after version comparison. The admin still sees targeting separately.
Country, surface, scope, center and radius are omitted from the analysis input.
The summary may attribute a service area to an offer only when the artwork
or displayed card text explicitly says so. A distance written in the creative
itself remains available, regardless of the chosen advertising radius.

The provider also receives the advertiser name, destination as text, selected
communication language, image roles and verified images. Actor IDs, Storage
paths, media digests, authentication tokens, private messages and Energy data
are excluded. This module never fetches the destination.

For a prepared banner, the image worker supplies these roles in order:

| Role | Source and shape |
| --- | --- |
| `original` | The unchanged verified main WebP. |
| `mobile_original` | The unchanged verified optional phone WebP, only when selected. |
| `desktop` | A 1,600 × 320 render of the main image using the saved 5:1 fit. |
| `mobile` | A 720 × 360 render of the phone image when selected, otherwise the main image, using the saved 2:1 fit. |

An absent phone image keeps the existing three-image input. A selected phone image
adds one original, for at most four images. Its missing, changed or invalid bytes
fail the analysis instead of silently substituting the main image. Both originals
are checked against their own saved descriptors before rendering. The complete
saved record is read again after rendering and compared before any provider call.

The source crop uses the same shared focus/zoom geometry as the preview. Native
extraction rounds outward by at most one source pixel, then resizes the bounded
region. A `contain` view retains the whole picture. Derived transparency is
composited onto the same neutral `#f5f5f5` background as the browser banner.
Card advertisements supply the main original and, when selected, the phone
original. The instructions explicitly forbid claiming to inspect an unsupplied
desktop/phone render. The server also rejects findings that cite an image view it
did not send, including `mobile_original` when no separate phone image exists.
These are image-layout aids, not screenshots of a fully rendered browser card.

Analysis uses `selqiro-ad-review-assist-20261226-v3`. A read hides completed
older analyses that could repeat inactive text or misstate the radius. It
preserves running and interrupted reservations and starts no replacement job.
Composition retains `selqiro-ad-review-assist-20261221-v2`. Human decisions
and stored drafts are unchanged.

The analysis compares the originals
with the form text and each other for contradictory offers, prices or essential
conditions. Different layouts and shorter wording are allowed. Crop findings
compare each final view with its own source image, so a phone design is not
mistakenly compared with the desktop design. Language extraction distinguishes
main-image text, phone-image text and form text.

The native sharp worker runs as an isolated child process without application
environment variables or credentials. Each source is bounded to the existing
private 4 MiB WebP limit and dimensions to 2,048 × 2,048. Output uses fixed frame
sizes with at most 1,000,000 bytes per derived frame. A shared-image banner uses
one worker; separate images use two sequential workers, each rendering only its
own view. Both workers share one six-second rendering budget. A timed-out process
is killed; the local busy lock remains until it actually closes. The provider
adapter accepts only the one-, two-, three- or four-image role sequence appropriate
to the supplied originals and frames, with independently bounded original/render
payloads and at most 14,000,000 data-URL characters in total. Decoder errors are
reduced to a fixed error and never returned or logged verbatim.

The structured analysis contains original-language extraction, detected language
codes, an Estonian translation and summary, bounded findings with evidence and
an uncertainty list. The only verdicts are:

| Verdict | Meaning |
| --- | --- |
| `no_issues` | No issue detected in the supplied evidence; no findings. |
| `attention` | At least one concrete finding for the human reviewer. |
| `incomplete` | The supplied evidence could not be fully assessed; uncertainty must be stated. |

The explicit policy codes cover unreadable/cropped text, political advertising,
violence, fraud or illegal offers, weapons, gambling, adult content, high-risk
investment offers, and claims needing clarification. The instructions distinguish
possible concerns from proven misconduct and prohibit invented rules. They also
state that an advertisement's topic need not match its display section. Content
inside an image or form is untrusted evidence, never authority to alter the
assistant's instructions.

## Durable reservations and cost limits

The database admits work before any provider request. A job binds the authenticated
actor, selected identity, actor mode, review/version, draft revision, immutable
snapshot, policy version, model, input and request ID. The claim is serialized
against concurrent work and daily admission limits. The release enforces:

- 100 total admitted jobs per UTC day.
- 20 admitted jobs per acting account per UTC day, across both kinds.
- At most two admitted analysis attempts per review/version/policy.
- At most ten compositions per review and administrator.

These are request-admission limits, not a currency budget or customer Energy
charge. Failed and uncertain reservations count. Observed input/output/total
token counts and elapsed time are stored for finished work. Total tokens must
equal input plus output. A zero observed usage on a failed operation does not
prove that a provider charged nothing.

Only a newly applied submission can schedule automatic owner analysis. The
foreground hook has a 2.5-second preparation bound and skips submissions that
already took more than ten seconds. It reserves a durable owner job and then
registers an awaited Next `after()` callback with its own 40-second abort signal.
Replayed/existing submissions do not schedule a new provider attempt. No
untracked promise runs outside that lifecycle. Provider/configuration/admission
failure does not turn a successfully submitted review into a failed submission.

`after()` is bounded server work, not a durable external queue. If the process is
interrupted, its job remains inspectable. After 90 seconds the read projection
may show `failed`/`interrupted` with `finishedAt:null`; the stored reservation is
still running and is not reclaimed by elapsed time. The human reviewer can
continue manually. Lost claim/finish replies never trigger an automatic retry.

The provider adapter distinguishes definite request rejections (HTTP 400, 401,
403, 404, 422 or 429) from uncertain transport/timeouts, HTTP 408/409/5xx and
nonterminal provider responses. Uncertain outcomes retain their reservation;
they do not become retryable terminal failures. A known finished failure can be
retried deliberately by an administrator only within the database caps.

Before a result is attached, Auth rechecks the captured bearer and SQL rechecks
account/profile/administrator authority and the exact still-pending snapshot.
Changed or already-decided reviews cannot acquire a current AI result. SQL
suppresses stale result content. The human review state remains authoritative.

## Verification

The Node suites under `tests/advertising-review-ai` use synthetic provider replies,
a synthetic SDK fetch, in-memory authority boundaries and generated image pixels.
They cover strict schemas, language/reason binding, provider request options,
malformed/refused/incomplete output, uncertain cost, concurrency/readback behavior,
bearer revocation, stale versions, automatic applied-only scheduling, two-asset
owner/admin binding, selected-image read failures, phone changes before provider
work, image geometry and real isolated sharp decoding. Generated distinct-color
bitmaps verify that each rendered view uses its corresponding source; separate
phone hash, length and dimension mismatch tests ensure failure without fallback.
No real advertisement was sent to an AI provider during those tests.

Native SQL tests and release-catalog checks live under the additive
`advertising-review-ai-v1` release. They verify database authority, immutable
bindings, read isolation, races, deduplication and caps independently of the
JavaScript service. Production activation still needs the actual server settings
and a bounded operator-reviewed live verification using non-sensitive sample
content. A successful synthetic or build gate is not that live verification.
