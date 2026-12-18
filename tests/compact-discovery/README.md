# Compact discovery browser checks

This focused suite uses the existing `tests/direct-discovery/fixture.jsx` to render the real three discovery routes, shell, shared location logic, result parsers and cards in React StrictMode. It bundles the current source and requires CSS and `BUILD_ID` from the candidate's production build. It does not substitute a hand-written layout or fallback CSS.

The shell's CSS-module class names are bound from the candidate's rendered products HTML and checked against its production stylesheet. The report records both bindings and the rendered HTML hash.

The fixture controls Next navigation, the signed-out account boundary, locale, anonymous viewer state and public service responses. Every request stays local; unexpected account, database or external operations fail the run. This checks presentation and interaction, not hosted database eligibility, real sign-in, publishing, production deployment or native Next routing.

## Run

Build the candidate first using the project's usual synthetic build environment. Install neither Playwright nor a browser into project dependencies solely for this suite. Point it at an existing controlled Playwright installation and Chromium:

```sh
SELQIRO_BROWSER_MODULES=/absolute/path/to/node_modules \
SELQIRO_BROWSER_EXECUTABLE=/absolute/path/to/chromium \
SELQIRO_COMPACT_DISCOVERY_CSS_ROOT=/absolute/path/to/selqiro \
SELQIRO_COMPACT_DISCOVERY_OUTPUT=/absolute/path/outside/selqiro/checks \
node tests/compact-discovery/browser.mjs
```

`CODEX_PRIMARY_RUNTIME_NODE_MODULES` is a fallback for the Playwright module location. The existing `SELQIRO_BROWSER_HELPER` mechanism is also supported for managed Chromium runtimes.

## Coverage

- Listings, services and jobs at 1280, 390 and 320 px: initial result position, page width, compact controls, retained mobile publishing shortcut and removed search-header publishing links.
- Native filter sheet: keyboard containment, Escape, opener focus restoration, document scroll restoration and viewport bounds.
- Confirmed location retained across keyword changes, closing an unconfirmed place draft and filter clearing; explicit country changes clear the stale center.
- A pending place confirmation is cancelled when the sheet closes; its late response cannot change the URL.
- Category choices reach each original search RPC and remain visible when reopening filters.
- Job employment/task/workload invariants and country-scoped remote search.
- Invalid common location stays visible and recoverable without silently querying a broader default country.

The output includes a synthetic report, source/build hashes and desktop/mobile screenshots. Keep generated output outside source control. The suite detects source drift during execution and fails if a component changes while it runs.
