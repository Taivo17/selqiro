# Historical homepage checks

The separate landing page shipped in `8d4e143` is superseded by direct
discovery entry. Its original proof files describe that release, not the
current entry behavior. Shared navigation tests here follow the corrected
canonical links. Current route/result/browser checks and evidence live in
`tests/direct-discovery`; do not rerun this historical browser fixture as a
current homepage acceptance check.

## Historical fixture and commands

`browser.mjs` bundles the actual V2 page, shell, header, mobile navigation,
homepage search feature, discovery hooks, HTTP response parsing and location
picker into a local Chromium fixture under React StrictMode. The only replaced
boundaries are Next router/link integration, signed-out account UI, locale
preferences and synthetic location HTTP responses. Discovery result pages are
route placeholders. No live account, provider, database or production service is
used.

Build the candidate first, then run:

```bash
SELQIRO_HOME_SEARCH_CSS_ROOT=/absolute/path/to/candidate \
SELQIRO_HOME_SEARCH_OUTPUT=/absolute/path/to/checks/home-search-browser \
SELQIRO_BROWSER_MODULES=/absolute/path/to/external/node_modules \
node tests/home-search/browser.mjs
```

`SELQIRO_HOME_SEARCH_CSS_ROOT` defaults to this checkout and must contain its
fresh production `.next/static` CSS and `.next/BUILD_ID`. No fallback styling is
used. Playwright can come from `CODEX_PRIMARY_RUNTIME_NODE_MODULES` instead of
`SELQIRO_BROWSER_MODULES`. A test-only browser distribution can be supplied with
`SELQIRO_BROWSER_HELPER`, or an executable with `SELQIRO_BROWSER_EXECUTABLE`.
Keep browser helpers outside application dependencies. This script does not
install packages or start a Next server.

The report covers all three search domains, country and confirmed-center
retention, selection/resolution blockers, stale response invalidation, malformed
URL recovery, request failures and retry, native browser Back, keyword and
confirmed-place Enter, synthetic IME composition events, interface-language
switching, header/mobile context navigation, and the 390 px and 320 px layouts.
Every case rejects unexpected requests. The bundle is also checked for unwanted
auth/database client imports.

`report.json` records browser version, boundaries, case requests/navigation,
source hashes, production CSS hashes, build ID, screenshot hashes, failures and
source drift. Browser artifacts default to `../checks/home-search-browser`,
outside the application build. Screenshots use the actual candidate CSS; this
fixture does not verify production deployment or real Next route transitions.

## Native Next route smoke

`native-next-smoke.mjs` starts the existing production build on a free local
port and verifies real router.push, Next Link and browser Back. It uses the
normal signed-out shell and locale provider. All external browser HTTP requests
receive a synthetic local failure; same-origin API requests are blocked too.
It does not verify real result rows or accounts. The owned browser and server
process group are closed in cleanup. Output is outside the source checkout.

```bash
SELQIRO_HOME_NATIVE_OUTPUT=/absolute/path/to/checks/home-search-native-next \
node tests/home-search/native-next-smoke.mjs
```

## Final candidate evidence

`proof/verification.json` binds the successful local build, 40 Node tests,
13 component-browser cases and 6 native-Next cases to source and artifact hashes.
The installer runs the 13 new navigation/submission tests and a fresh build on
the Mac. Local proofs do not establish a hosted deployment or user acceptance.
