# Clearing the discovery place — focused regression

The shared town/region field treats an explicit empty or whitespace-only edit
as whole-country search. It preserves the selected country, keyword and the
current domain filters, removes the search center and stale location paging,
and shows newest first. Nonempty unconfirmed text remains an edit in progress.

## Run

Build the current candidate first, then run:

```sh
SELQIRO_BROWSER_HELPER=/absolute/path/to/chromium/build/index.js \
SELQIRO_CLEAR_LOCATION_OUTPUT=/absolute/path/to/checks/clear-location-browser \
node tests/clear-location/browser.mjs
```

Playwright is resolved through `SELQIRO_BROWSER_MODULES` or the runtime's
`CODEX_PRIMARY_RUNTIME_NODE_MODULES`. A locally installed Chromium can instead
be selected with `SELQIRO_BROWSER_EXECUTABLE`. The default CSS/build ID comes
from this candidate's `.next`; `SELQIRO_CLEAR_LOCATION_CSS_ROOT` is only an
explicit alternate CSS input and is recorded as such by its hashes/build ID.
Do not treat a run with old CSS as verification of a new candidate build.

## Eight checks

- Products: partial text blocks old cards; emptying the field restores the
  selected country's cards while retaining keyword and condition.
- Services: the same path retains Finland and the service category.
- Jobs: the same path retains country, category, employment and working time.
- A held nearest-results request is aborted on clear; releasing the stale
  response cannot restore distances or the old center.
- Whitespace clearing removes a stale sort/cursor/offset and begins a fresh
  first-page read while retaining keyword and condition.
- Invalid shared URLs stay blocked when the already-empty field mounts or
  receives focus. Clearing never happens merely because an initial value is
  empty.
- 390 px and 320 px layouts each execute the actual clear interaction and
  return the selected country's cards without horizontal overflow.

Each loaded-state assertion checks the actual cards, the displayed newest-first
label and the search transport arguments (including null center/cursor).
All cases assert that no profile/auth or other non-public transport is used.
The report binds the actual bundled application source and production CSS by
SHA-256, records browser errors/blocked requests and checks source drift.

## Evidence and limits

`proof/browser.json` records **8/8 passing cases** on the candidate build.
The source is bundled from the actual products/services/jobs route components,
shared picker/hooks/parsers and result cards in React StrictMode. The reused
`tests/direct-discovery/fixture.jsx` controls Next router/link, locale,
anonymous viewer/account and public RPC/location transports. Data is synthetic;
this verifies UI state and request contracts, not server-side geographic
eligibility/ranking, authentication, deployment, actual Safari or a real phone.
The output directory contains the desktop and mobile screenshots. The desktop
and 320 px images were visually inspected; results may require scrolling below
the location controls on narrow screens.

## Hook regression gate

```sh
node --test --test-reporter=tap tests/clear-location/frontend.test.cjs
```

Ten new cases compose the actual picker and URL hook in the existing controlled
harness: EE/FI and whitespace clear, partial edits, late suggestions/selection,
IME composition, malformed/unresolved URL, and all-domain URL preservation.
The previous runtime fails seven of these cases; the corrected runtime passes
all ten. The complete Mac gate adds the existing entry/navigation/location
regressions for 54 passing tests; see `proof/verification.json` and
`proof/all-tests.tap`. Build, browser and prior installation evidence are
linked there with their SHA-256 values and explicit boundaries.
