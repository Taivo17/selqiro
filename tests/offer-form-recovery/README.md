# Offer form recovery regressions

## Current service behavior

A strict actor/request/attempt-bound `published` receipt finishes a new service.
The creation page shows the saved title and links to view, edit or add another
service. It does not wait for a separate owner display read. The canonical edit
page still needs a strictly parsed owner snapshot before enabling edits.

A retained unfinished command appears in the form. “Continue editing” records
that intent locally, then durably cancels the exact old request before allowing
changes. A lost cancellation reply is reconciled from status on remount. “Clear
fields” clears only after confirmed cancellation; if publication won that race,
the saved service remains visible. Original photo files must be selected again
when they are no longer available in browser memory. A published result can
start a fresh form without another prepare or publish request.

The journal remains scoped to user, active profile and service/create context.
Cross-tab cancellation and reset compare the displayed immutable command and
known attempt. A newer journal is reconciled without being cancelled or cleared.
Removing a completed journal in another tab cannot turn its submitted fields into
a fresh publishable copy. Unrelated local text, photos and an explicitly chosen
location are preserved when another tab completes its own new service.

## Evidence boundaries

The user screenshots establish that service creation can remain disabled after
publication. They do not reveal the underlying failed owner-read response. Source
inspection established the permanent-lock mechanism: the final publication
receipt previously became terminal only after an independent owner read passed.
That failure retained the completed create journal and blocked every new form.

The strict owner, publication receipt and location parsers remain unchanged.
Actual local native PostgreSQL prepare/publish/owner responses with zero and two
managed images passed those parsers during diagnosis, including the typed
location envelope. This does not identify the original production read failure.
No database changes, identity merges, live account writes or production checks
are implied by these fixtures.

## Focused automated checks

From the repository root:

```sh
node --test \
  tests/service-publication-session.test.cjs \
  tests/offer-location-v1/service-session.test.cjs \
  tests/service-editor-flow.test.cjs \
  tests/service-publication-feedback.test.cjs \
  tests/offer-location-v1/service-draft.test.cjs
```

The 102 checks cover publication without owner-read dependency, strict failed
owner reads for existing edits, exact pending fields and currency, cancellation
failure and lost reply, publication winning a cancellation race, duplicate
prevention, cross-tab ownership, deliberate location clear/keep/reselection,
fresh profile defaults and remembered service currency. Control-markup tests use
actual React DOM server rendering. Hook and editor-flow tests use deterministic
effect scheduling, not a browser.

## Browser fixtures

```sh
SELQIRO_BROWSER_EXECUTABLE=/path/to/actual/chromium node tests/offer-form-recovery/browser.mjs
SELQIRO_BROWSER_EXECUTABLE=/path/to/actual/chromium node tests/offer-location-v1/job-hook-browser.mjs
```

The recovery fixture bundles actual React StrictMode, ServiceEditor with its
owner/publication/location hooks and JobEditorPage/useJobEditor/form/API. Auth,
remote HTTP, policy/category catalogs, photos and unrelated cards are synthetic.
It blocks external network access. Service cases cover retained and newly
published results, immediate next form, unfinished form restoration and clear,
lost cancellation reply after remount, and publication winning the clear race.
The existing profile-default and job navigation cases remain present.

For compilation without browser execution:

```sh
SELQIRO_FORM_RECOVERY_BUILD_ONLY=1 node tests/offer-form-recovery/browser.mjs
```

This produces `status: "COMPILED_ONLY"`, `passed: null` and an empty cases list.
The current execution environment has a Chromium launcher but lacks the browser
executable it launches. The updated fixture compiled successfully, but no
browser, visual, live-account or production PASS is claimed. These browser
fixtures and the reported real account flows still need an installed browser.
