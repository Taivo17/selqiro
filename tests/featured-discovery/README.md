# Featured discovery regression checks

These checks cover the featured discovery strip and its navigation contracts. They use synthetic offers; they do not activate, charge for, or inspect a real featured campaign.

## Pure return and response checks

Run the focused Node tests from the repository root:

```sh
node --test tests/featured-discovery/*.test.cjs
```

The return tests exercise actual context parsing, per-history-entry visit seeds, filter preservation, bounded storage, exact offer kind/ID matching, explicit detail return, repeated browser Back/Forward, source URL and audience binding, stale metadata rejection, and unavailable session storage. They do not prove browser layout or Next router behavior.

## Actual-component browser suite

First build the candidate with the project's normal production build. The suite requires its `.next/BUILD_ID`, generated CSS and server-rendered header class names. It does not substitute development CSS or inject layout shims. Opaque production CSS module classes are bound by the exact complete set of local export names present in that candidate's CSS.

```sh
SELQIRO_BROWSER_MODULES=/path/to/node_modules \
SELQIRO_BROWSER_HELPER=/path/to/@sparticuz/chromium \
SELQIRO_FEATURED_DISCOVERY_OUTPUT=/absolute/path/outside/the/build \
SELQIRO_FEATURED_PROOF_MODE=final \
node tests/featured-discovery/browser.mjs
```

`SELQIRO_BROWSER_MODULES` must contain Playwright. It defaults to `CODEX_PRIMARY_RUNTIME_NODE_MODULES`. A locally installed Playwright can also be used. `SELQIRO_BROWSER_EXECUTABLE` may supply Chromium directly instead of `SELQIRO_BROWSER_HELPER`. `SELQIRO_FEATURED_DISCOVERY_CSS_ROOT` optionally points to the exact candidate build root; it defaults to this repository. Output must stay outside `.next`. The mode defaults to `iteration`; use `final` only after application source and the candidate build are frozen together.

The runner bundles the actual products, services and jobs pages, shell, discovery parsers, rail/grid, compact and ordinary cards, featured impression observer, return helpers and the actual detail Back controls. React StrictMode is enabled. It starts a loopback-only fixture server and blocks non-local browser requests.

Controlled boundaries are limited to Next Link/router navigation, the account actor and account menu, locale, and public transport. The detail body is a placeholder, but its Back component is real. `tests/direct-discovery/fixture.jsx` returns empty featured results by default to preserve the existing direct/compact scenarios. Featured scenarios produce 35 synthetic offers, valid response envelopes and cursor pages, deterministic order per visit seed, independently resolved ordinary-card badges, issued synthetic impression tokens, delayed requests, errors and expiration. These transport responses deliberately do not implement database eligibility, privacy filtering or ranking. Account/profile changes use the real identity-change and provider-control event protocol with a synthetic actor; no identity loader is replaced inside `useFeaturedReadScope`.

The suite checks:

- All three discovery routes at 320, 390, 1280 and 1600 CSS pixels: at most 15 selected cards, one complete card plus a next edge on phones and three or four plus a next edge on desktop, compact cards, and no document horizontal overflow.
- Optional desktop arrow visibility and disabled ends, reduced-motion navigation, native horizontal wheel/trackpad delta and an actual Chromium touch gesture, ordinary vertical wheel scrolling, keyboard focus exposure and absence of automatic movement.
- Header View all, retained filters and visit order, no seed in the public URL, bounded 30 + 5 pagination, and clearing filters while retaining all mode and confirmed location.
- Featured badges on ordinary offers outside the selected 15, using the independent status response.
- Actual listing, service and job detail Back controls and repeated browser Back/Forward, including duplicates in ordinary results, horizontal offset and vertical anchor restoration. All-mode detail return resumes only its bounded cursor page; Show from beginning returns to its first page.
- Manual input cancelling both featured and ordinary anchor restoration while the other asynchronous layout remains pending; no delayed jump or lingering manual scroll-restoration ownership.
- Empty/unavailable featured reads without blocking ordinary results; recoverable all-mode error and explicit all-mode empty state; automatic expiry without removing an ordinary offer.
- Actual IntersectionObserver dwell: at least 50% visibility for a continuous second, no count for briefly passed cards or merely selected/offscreen cards, and no count through a covering filter dialog.
- Active-profile changes retiring prior content and aborting pending work; new profile/cross-tab identity versions producing a new seed and cursor; provider-only refresh preserving visit order.

`report.json` records every case, synthetic request/navigation/impression records, explicit mock boundaries, candidate build ID, production CSS hashes, rendered header source hash, actual bundled-source hashes, bundle hash, screenshots, browser errors and forbidden requests. Source files are hashed again after the run; any drift fails the proof. A successful synthetic report is not evidence that the migration was installed, a hosted deployment was checked, a charge occurred, or a real user's campaign/impression exists. Real Next routing integration and database authority require their own gates.

Visibility is the clipped geometric intersection reported by IntersectionObserver. The filter dialog explicitly disables dwell; fixed header/mobile-navigation overlays are not subtracted from the observer rectangle. The proof therefore establishes geometric exposure and dwell, not unobstructed pixels in every overlapping UI state, human attention or billable monetary amounts.
