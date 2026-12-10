# Direct discovery regression

This suite verifies the existing discovery pages as the portal entry. The
historical `tests/home-search` evidence is left unchanged.

## Controlled component browser test

`browser.mjs` renders the actual products, services and jobs routes under React
StrictMode. It retains `ListingSearchPage`, `LocationResults`, `SearchResultCard`,
the other domain cards, search/location hooks, response parsers, shell and
navigation. Only Next link/history integration, the signed-out account and
anonymous viewer boundaries, locale preference and public transports are
controlled. Synthetic wire records exist only in `fixture.jsx`; they are not
application content. The detail destination is a placeholder, while card return
metadata and browser Back use the actual discovery implementation.

After building the candidate, run:

```bash
SELQIRO_DIRECT_DISCOVERY_CSS_ROOT=/absolute/path/to/candidate \
SELQIRO_DIRECT_DISCOVERY_OUTPUT=/absolute/path/to/checks/direct-discovery-browser \
SELQIRO_BROWSER_MODULES=/absolute/path/to/external/node_modules \
SELQIRO_BROWSER_HELPER=/absolute/path/to/test-browser-helper.js \
node tests/direct-discovery/browser.mjs
```

The CSS root defaults to the checkout and must contain its production
`.next/static` CSS and `.next/BUILD_ID`; no fallback styles are supplied.
`CODEX_PRIMARY_RUNTIME_NODE_MODULES` can provide Playwright instead of
`SELQIRO_BROWSER_MODULES`. A browser executable can be supplied with
`SELQIRO_BROWSER_EXECUTABLE` instead of a helper. Keep browser tooling outside
application dependencies.

The nine cases cover initial cards with an empty keyword, immediate keyword
updates, center resolution before result reads, common context across all three
domains and the logo, unconfirmed-place recovery, country changes, malformed
common context, visible read errors and retry, card detail/Back return, and the
390 px and 320 px layouts. Desktop has one visible domain navigation; mobile has
three domain choices and four bottom actions. Mobile screenshots separately show
the initial viewport and the scrolled results. Results load before typing, but
the existing location controls can place cards below the first mobile viewport.

## Native Next production smoke

`native-next-smoke.mjs` starts its own built Next server on a reserved local port,
checks real HTTP redirects and hydrated route navigation, and shuts down the
owned browser and server process group. Build using explicit synthetic settings:
`NEXT_PUBLIC_SUPABASE_URL=https://selqiro-build.invalid`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY=synthetic-home-build`, and
`NEXT_PUBLIC_SELQIRO_V2_LOCAL_INTEGRATION=v1`. Environment files are rejected by
the smoke test.

```bash
SELQIRO_DIRECT_NATIVE_OUTPUT=/absolute/path/to/checks/direct-discovery-native \
SELQIRO_DIRECT_NATIVE_BROWSER_MODULES=/absolute/path/to/external/node_modules \
SELQIRO_DIRECT_NATIVE_BROWSER_HELPER=/absolute/path/to/test-browser-helper.js \
node tests/direct-discovery/native-next-smoke.mjs
```

Its seven cases include nine real 307 entry redirects, single legacy-domain
selection, preservation of all other query values and duplicates, direct
listings hydration with an initial empty-query read, actual Next links and Back,
the logo destination, malformed-location blockers, and both mobile widths.
Every nonlocal request and same-origin API request receives a local synthetic
failure. Thus this test verifies real Next routing and the visible offline state;
the controlled component test separately verifies successful result-card
rendering. Neither suite verifies hosted data eligibility, ranking, provider
availability, authentication or deployment.

Both reports record source/build or source/CSS hashes, browser version,
screenshots, request/navigation evidence, failures and drift. Browser dependencies
are preparation tools and are not installer prerequisites. The application
updater can run the separate pure `entry.test.cjs` contract tests.
