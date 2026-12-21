# Saved advertisement destination check

This client feature reads a separate destination-reputation result for a current saved advertisement review. Manual content approval remains independent and neither operation publishes an advertisement.

The owner and administrator panels use separate authenticated `owner-read`, `owner-check`, `admin-read`, and `admin-check` application endpoints. Commands contain the actor identity, review ID, expected review version, and a fresh check request ID. The browser never supplies a destination URL, provider output, or credentials to Google. The server resolves the submitted URL from the saved review.

## User actions

- Mounting, rendering and **Refresh result** only read saved results. They never start a lookup.
- **Check destination** and **Check again** explicitly request a lookup. Automatic lookup immediately after a new review submission is owned by the submission handler, outside this component.
- The pre-submission notice and panel explain that Google receives the saved URL, without advertisement images or text, and that both false positives and false negatives are possible.
- Current pending and approved reviews may show the panel. Dirty owner drafts and stale review versions do not retain the old result panel.
- A provider result is evidence about the submitted address only. The destination page and its redirects are not opened or inspected.

## Result validity and recovery

`presentation.ts` never presents an expired match as an active warning or an expired no-match result as a current conclusion. The browser clock updates at expiry, when a retry becomes available, and on focus or visibility changes. A different result starts with no conclusion until its clock binding is current.

Valid threat warnings use qualified language, the exact **Advisory provided by Google** attribution, and the required per-threat information links. Those warnings and links disappear at expiry.

The session is bound to the exact actor, review version and draft revision. Context replacement, disposal, stale receipts and authorization failures discard private output. A lost check response is followed by one read, never another write. Unknown local operations keep the panel read-only until an authoritative read confirms completion or, after at least 60 seconds, confirms an absent/terminal/old uncertain job. A subsequent explicit action gets a new request ID. Server-provided `retryAt` also gates the button and session; no retry happens automatically. An `invalid_url` result directs the advertiser to save and submit a public HTTPS URL without private sign-in details.

## Verification

`tests/advertising-link-safety/client.test.cjs` exercises transport boundaries, context fencing, uncertain-write recovery, provider cooldown, invalid URLs, expiry and rendered warning/disclosure wording.

`tests/advertising-link-safety/browser-smoke.cjs` runs the real client panel/session/clock/lease in Chromium with synthetic authentication and responses. It uses CSS from an existing Next build and does not start a build. External requests are blocked. Its cases cover desktop and phone layouts, Estonian and English, warning expiry without a request, explicit uncertain-write recovery, administrator endpoints, manual approval independence, actor replacement and logout.
