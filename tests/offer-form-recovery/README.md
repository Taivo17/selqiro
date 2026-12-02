# Offer form recovery regressions

This change separates a confirmed service publication from failure to read its
saved details, exposes retained-publication recovery above disabled fields, and
allows an untouched failed profile-default lookup to be retried. Job editor
initialization uses bounded read recovery already used for the owner's job list;
its policy and existing-job reads run sequentially.

## Evidence boundaries

The user's screenshots show disabled new-service fields, a service that is public
while its edit page cannot load, and a job form that opens after refreshing. They
do not expose HTTP responses or SQL error codes. Source inspection established
that unresolved service journals lock fields while the old recovery controls
were below the form; a bound `published` receipt could be followed by failed
owner readback and generic save feedback; failed initial defaults had no direct
retry. These paths are reproduced by the Node tests. `55P03` is a synthetic fault
used to test a bounded recovery boundary, not a confirmed live diagnosis.

No deterministic strict-envelope mismatch was found between the retained service
owner/location SQL functions and their TypeScript parsers. Inspected auth-state
callbacks defer asynchronous auth/database work. The patch preserves those
parsers, actor checks, immutable journals, and explicit write reconciliation.
Only owner/default reads gain an extra attempt; denied or malformed responses and
writes do not.

## Automated checks

From the repository root:

```sh
node --require ./tests/offer-location-v1/server-only-test-marker.cjs --test \
  tests/job-editor-read-recovery.test.cjs \
  tests/job-owner-read-recovery.test.cjs \
  tests/offer-location-v1/default-read-recovery.test.cjs \
  tests/offer-location-v1/service-draft.test.cjs \
  tests/offer-location-v1/job-default-retry.test.cjs \
  tests/offer-location-v1/service-transport.test.cjs \
  tests/offer-location-v1/service-session.test.cjs \
  tests/service-editor-flow.test.cjs \
  tests/service-publication-feedback.test.cjs
```

The 87 checks cover identical-actor bounded retry, cancellation, terminal denials
and malformed envelopes, single-dispatch writes, restored journals, publication
acknowledgment followed by owner-read failure, no duplicate publication, manual
location winning over a late or explicitly retried default, and Estonian/English
recovery controls. The control-markup tests use actual React DOM server rendering.
The hook/flow tests use deterministic effect scheduling, not a browser.

## Browser fixtures

```sh
SELQIRO_BROWSER_EXECUTABLE=/path/to/chromium node tests/offer-form-recovery/browser.mjs
SELQIRO_BROWSER_EXECUTABLE=/path/to/chromium node tests/offer-location-v1/job-hook-browser.mjs
```

The new fixture uses actual React StrictMode, ServiceEditor with its owner,
publication and location hooks, and JobEditorPage/useJobEditor/form/API. Auth,
remote HTTP, policy/category catalogs, photos and unrelated cards are synthetic.
It blocks external network access. Intended cases are retained-operation recovery
at the top of the service form, confirmed publication with failed readback and
one publication dispatch, explicit profile retry, late default versus manual
choice, and job form initialization after client navigation without refresh.
The existing job hook browser fixture adds explicit retry and manual-priority
cases.

In the current execution environment the new fixture bundled successfully, but
Chromium could not launch because its executable was absent. The parent agent's
standard Playwright browser download was denied by the environment network
boundary. The generated `report.json` therefore records `passed: false` and an
empty cases list. No browser, visual, live-account or production PASS is claimed.
These fixtures must run in an environment with an installed browser; deployment
and the reported real account flows still require verification.
