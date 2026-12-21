# Saved advertisement destination reputation

## Scope

This release adds Google Web Risk Lookup checks to the private advertisement
review. It checks the exact submitted HTTPS URL against the MALWARE,
SOCIAL_ENGINEERING and UNWANTED_SOFTWARE lists. It does not retrieve the target
webpage, follow redirects, evaluate the advertised business or activate public
advertisements. Content approval, this evidence and future publication are
separate decisions. Every response retains `scope: submitted_url_only` and
`publishable: false`.

The provider is enabled only with the server environment variables
`SELQIRO_AD_LINK_CHECK_ENABLED=1` and `GOOGLE_WEB_RISK_API_KEY`. Missing or invalid
configuration leaves content review usable and visibly reports that this check
is not configured. No key is placed in browser code or a NEXT_PUBLIC variable.

## User experience

A newly applied review submission can schedule one initial check. Merely opening
the editor, preview or review reads saved evidence without contacting Google.
The advertiser sees a disclosure before submission: the saved public URL is sent
to Google, and both missed risks and incorrect warnings are possible. Obvious
credential-bearing query/fragment keys are withheld, without silently stripping
the credential and checking a different URL. This filter cannot prove that every
URL is free of secrets; an advertisement must use a publicly shareable address.

Owners and active administrators can explicitly recheck a current pending or
approved review. A saved content approval may change the review's decision
version while the URL and creative snapshot stay identical; its existing link
evidence remains attached to that unchanged snapshot. Unsaved edits hide the
owner's old result. Saving a changed draft invalidates its old review binding.

The visible outcomes distinguish not checked, running, no known threat found,
possible threat, expired and inconclusive. The no-match label is not a safety
certificate. Active positive warnings use qualified wording, Google's required
attribution and threat-specific help links. An expiry timer removes the warning
without waiting for a page reload or silently making a new external request.

## Authority and version binding

The browser sends actor expectations, review ID, expected review version and an
explicit request ID for a check. It cannot provide a URL, provider result, policy,
actor mode or publication flag. The API action fixes owner/admin mode. The server
verifies the captured bearer, and service-only SQL entrypoints independently
check the active account/profile or administrator authority.

Jobs bind the actor, review, immutable draft revision, snapshot digest, saved URL
digest, policy and request ID. The URL itself is read from the authorized saved
draft immediately before provider work; it is not supplied by the caller. Auth
and database binding are checked again before attaching any result. The private
job table has RLS, no public data policy and no direct application-role grants.
It stores validated bounded evidence, not provider error bodies or API keys.

## Bounded provider and retry behavior

The only outbound endpoint is Google's `v1/uris:search`. The key travels in the
`x-goog-api-key` header. Redirects are rejected. The complete request, including
body streaming, has a five-second deadline and a 64 KiB response bound. HTTP200
with exactly an empty JSON object is the sole no-match response. Unknown fields,
unsupported threat types, missing/invalid expiry, oversized bodies and transport
errors produce no positive safety conclusion.

A durable claim is committed before the provider call. An unknown claim reply
does not permit dispatch. An unknown finish reply permits readback, not a second
provider request. Every external reservation counts even when its final cost or
result is unknown. A new explicit attempt can recover an abandoned request after
at least 60 seconds, subject to all database limits. Repeating the original
request ID returns its existing job and cannot dispatch again.

The initial limits are 500 external reservations per UTC day globally and 20 per
acting account. At most one lookup for an identical saved URL/policy is in flight,
with a 60-second minimum interval. An additional cap of 2,000 total job records
globally and 100 per account per UTC day bounds cached-request writes. Provider
failures apply shared exponential backoff and bounded Retry-After, up to one hour.
These are request-admission limits, not a billing guarantee or an Energy charge.

An unexpired positive response is reused across the exact same saved URL and
policy until Google's exact expiry. No-match evidence is reused only for the
same review/snapshot for one hour, which is Selqiro's own freshness policy.
Hashing the exact saved URL is deliberately conservative; equivalent URL
spellings are not a claim of full Google canonicalization. The validated saved
string is sent unchanged in Google's `uri` parameter, so the request and its
cache/admission key use the same spelling. Surrounding whitespace is rejected.

Initial checks use bounded Next `after()` work after a new successful submission.
The 2.5-second foreground reservation and 40-second background task do not form
a durable worker queue. Scheduling failure or process termination leaves the
reservation visible for explicit recovery and never reverses the saved review.

## Verification and release boundary

Synthetic protocol/provider/server/client tests cover rejected input, authority,
version changes, deadline/body failures, no automatic retries, cache semantics,
expiry and owner-context clearing. Native PostgreSQL fixtures independently test
permissions, race behavior, admission limits and the release catalog. Browser
fixtures use real UI components with synthetic account/server responses and do
not contact Google or private live accounts.

The additive release under `supabase/releases/advertising-link-safety-v1` checks
the previous catalog, permits at most one guarded schema application and then
requires an independent read-only confirmation. The updater does not configure
Google, change Vercel variables or send advertisements to a provider. Installing
code and SQL does not prove a live provider check. Configuration and an explicit,
non-sensitive live smoke check must be confirmed separately.

Before public advertisement activation, redirected destinations, actual landing
page behavior, runtime freshness and the publication/click policy remain a
separate implementation task. A reputation no-match must never bypass those
future requirements.

## Primary provider references

- [Lookup API](https://docs.cloud.google.com/web-risk/docs/lookup-api)
- [REST response contract](https://docs.cloud.google.com/web-risk/docs/reference/rest/v1/uris/search)
- [Caching](https://docs.cloud.google.com/web-risk/docs/caching)
- [Status codes and backoff](https://docs.cloud.google.com/web-risk/docs/status-codes)
- [Warning wording, attribution and expiry](https://docs.cloud.google.com/web-risk/docs/user-warnings)
- [Server API-key use](https://docs.cloud.google.com/docs/authentication/api-keys-use)
- [Web Risk pricing](https://cloud.google.com/web-risk/pricing)

Reviewed for this implementation on 21 December 2026. No Update API, Evaluate
API, Submission API or automated scheduled URL scanning is part of this release.
