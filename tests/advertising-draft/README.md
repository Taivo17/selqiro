# Advertising draft browser fixture

This isolated fixture imports the real advertisement editor, fields, preview,
draft session, owner lease and photo processing. It creates no
production route and does not change application authentication. The only
module replacements are Next Link (an ordinary anchor), the language provider
(an ET/EN context) and the server store (an isolated synthetic IndexedDB store).
Its page shell and three actor contexts are synthetic. The account-store
simulation uses a separate database from the preserved browser draft import.

## Prerequisites

- The repository's lockfile dependencies are installed, including its pinned
  Next.js version, TypeScript and Sharp.
- A fresh `npm run build` has completed for the same source. The fixture uses
  the generated `.next/static` CSS, so the build must be repeated after changing
  any rendered classes. No development server is needed.
- Playwright and a compatible Chromium executable are available on the test
  machine. The script does not install a browser or modify package dependencies.
- Run from the repository root with Node.js compatible with this project.

The current workspace supplies Playwright at
`/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright`.
That is the harness default. Set `SELQIRO_PLAYWRIGHT_PATH` to an installed
Playwright module path on other machines. If `SELQIRO_BROWSER_EXECUTABLE` is
omitted, Playwright uses its normal Chromium cache. Otherwise it must point to
an existing, executable Chromium binary, not a broken wrapper or symlink.

## Run

```sh
npm run build
SELQIRO_PLAYWRIGHT_PATH=/absolute/path/to/playwright \
SELQIRO_BROWSER_EXECUTABLE=/absolute/path/to/chromium \
SELQIRO_ADVERTISING_BROWSER_OUTPUT=/absolute/path/outside/repository/evidence \
node tests/advertising-draft/browser-smoke.cjs
```

When using the supplied Playwright path and an installed default browser cache:

```sh
node tests/advertising-draft/browser-smoke.cjs
```

The default evidence directory is `../evidence`, relative to the repository.
The temporary bundle, transpile loader, mocks, synthetic image files, screenshots
and JSON result are written there. No raw generated evidence belongs in source
control. The local HTTP listener uses an automatically allocated loopback port
and closes when the test ends.

## Intended assertions

- Explicitly saving draft fields persists them across the synthetic account
  store's IndexedDB reload.
- JPG, PNG and WebP photo previews load. An unsupported replacement keeps the
  previous photo. Saving and reloading restores photo bytes.
- Legacy profiles A/B on one synthetic account and profile C on another account
  have separate drafts. Returning to A restores only A's saved draft.
- Two browser tabs editing the same saved revision trigger the actual
  compare-and-set conflict. The conflicting tab retains its unsaved text and
  can confirm loading the saved version.
- Cancelling deletion retains the draft; accepting deletion writes a tombstone
  and a reload remains empty.
- Cancelling navigation through a synthetic header anchor retains unsaved
  input. Confirmed navigation leaves without silently persisting the changes.
- Desktop 1440 px, phone 390 px and phone 360 px have no page-level horizontal
  overflow. Screenshots are taken at desktop and phone sizes.
- Changing the interface language preserves the draft and exposes English
  controls.
- No external website/image request or browser JavaScript error occurs.

Every network request outside the fixture's loopback origin is blocked and
recorded. Test content uses `example.com` and local synthetic images. Nothing
is sent to an advertisement destination or production service.

## Result boundaries

`advertising-browser-result.json` lists executed cases, source/CSS hashes,
screenshots and failures. `PASS` requires all assertions to complete. A missing
browser produces `BROWSER_NOT_EXECUTED`, with zero executed cases and no
screenshots; a successful bundle alone does not establish correct rendering or
interaction. Source changes during a run make the result fail.

This fixture does not verify the real signed-in account wrapper, Supabase
authorization, real Next.js client-router transitions, browser Back/Forward
navigation, mobile browser chrome or production deployment. It does not cover
real server draft storage or authorization, local place lookup, campaign
activation, payment, invoice generation or a remote media upload.
The header-anchor check exercises the document click
guard through a same-origin anchor; it is not proof of all application routes.

In the current preparation environment the isolated bundle compiled, but the
browser scenarios were **not executed**: the Playwright browser cache is absent
and `/usr/bin/chromium` points to a missing executable. No screenshot or visual
approval is implied by these files. Re-run in an environment with Chromium
before marking browser validation complete.
