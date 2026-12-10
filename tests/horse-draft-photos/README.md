# Existing horse draft photo picker regression

## Recorded verification

- Baseline: the controlled focus/input regression fails on the original
  application; the editor becomes ready again with zero photos.
- Focused Node event/state checks: **9/9 passed**.
- Fresh local production build: **passed**, exit 0, application inputs unchanged;
  build ID `c09Y8wPuxnFF3685Z7_SW`.
- Final Chromium run using that build's CSS: **9/9 passed**, no page errors or
  unexpected external requests. The local JPEG preview decoded, and saved title
  and offer ID remained intact. PNG selection/retry also decoded successfully.

`proof/` contains the baseline, final Node TAP/report, successful build log/report,
final browser report and selected-photo screenshot. The aggregate manifest binds
the artifacts and four changed application files by SHA-256. These are local
checks with the synthetic service boundaries described below.

## Observed defect and regression boundary

The recorded baseline uses the unchanged application from
`c3185be59e7412f9a22fdc799690d419ee6bb77c`. The actual editor, gallery,
owner-context hook, location hook and publication session render in Chromium.
A native file input receives a JPEG while a focus-triggered owner read is
pending. Its enclosing fieldset is disabled and the old gallery handler exits
before copying or resetting the input. After the same owner is confirmed, the
editor returns to `publication-edit` but still shows `0 fotot 10-st`.

The test controls the DOM `focus` / native input `change` ordering and delays
the synthetic profile response. It does not automate a macOS operating-system
dialog. It does not claim that the phone's existing-draft editor has been
tested by the user.

The earlier seven SOURCE recovery checks have a narrower boundary. Their
existing-draft case calls a stub gallery's `onChange` directly and uses a
synthetic owner context. That verifies the downstream edit command, existing
offer ID and synthetic publication/readback flow. It does **not** establish
that the real photo picker accepts files. The earlier evidence remains
unchanged; this regression fixture covers that missing DOM/event path.

## Change

Each authorized picker opening captures a permission for the current owner,
offer and snapshot, and the publication session. The input copies its files and
clears its value immediately, even while the owner is being checked again.
Those files stay only in memory until the same scope becomes ready. The append
uses the latest gallery, preserves its primary image and retains the ten-photo
limit and file validation.

Hard identity changes, sign-out, explicit reload, snapshot adoption and session
changes revoke the opening. A session leaving `editing` revokes it synchronously
through the existing session subscription, even if it returns before a React
render. A new user/offer capture function also revokes the old opening when the
child's committed props change, before a parent effect can run. A disabled or
unopened picker cannot authorize files. The existing publication readiness
gate remains in place.

This changes local selection only. It adds no upload retry, server command,
database operation, Storage policy, dependency or publication protocol.

## Run the focused Node checks

From the repository root with its installed locked dependencies:

```sh
node --test --test-reporter=tap tests/horse-draft-photos/selection.test.cjs
```

The nine tests execute the real selection controller with synthetic permission
and session events. They cover pending readiness before React commits, single
consumption, disabled openings, cancellation and same-file retry, irreversible
scope revocation, session transitions, current-gallery append, file validation
and capacity. `all_tests.json` contains their exact ordered names.

`SELQIRO_HORSE_PHOTOS_OUTPUT` explicitly opts into a private output directory
for `selection-report.json`. Without it the Node suite emits TAP only and
does not write an extra proof file; the Mac updater owns its own journal.

## Run the real component browser checks

```sh
node tests/horse-draft-photos/browser.mjs
```

The runner uses the repository's existing Next compiler, TypeScript, React and
Sharp, with environment-provided Playwright and Chromium. It does not modify
the package manifest or lockfile. Optional runner settings are:

- `SELQIRO_BROWSER_MODULES`: directory containing Playwright.
- `SELQIRO_BROWSER_EXECUTABLE`: Chromium executable path.
- `SELQIRO_BROWSER_HELPER`: optional environment-owned Chromium helper.
- `SELQIRO_HORSE_PHOTOS_OUTPUT`: output directory for the report and screenshots.
- `SELQIRO_HORSE_PHOTOS_CSS_ROOT`: repository worktree containing the fresh
  production `.next/static` CSS to use for the final browser pass.

The browser suite uses actual React StrictMode, Next Link, language provider,
editor, gallery, owner context, location hook, publication controller, native
input events and local object-URL previews. Only Supabase Auth/database reads
and outbound HTTP responses are synthetic. Unexpected writes are rejected and
recorded; no production account, upload or database is used.

The nine cases cover JPEG selection during a delayed focus read, a decoded local
preview (`naturalWidth > 0`), saved title and offer ID, PNG selection and retry,
identity change and return, failed owner read, unknown session recovery,
explicit reload, unauthorized input events, MIME/empty-file validation, the
ten-photo limit and sign-out. This is a focused selection regression suite;
actual Production publication still requires the user's subsequent flow.

## Screenshot distribution

The two synthetic browser screenshots are retained in the downloadable release
under `proof/browser-screenshots/`. They are not repository files and are not
installed into the Mac source tree. The validation record retains their exact
hashes and sizes. Textual reports remain in this folder. This packaging change
does not change application code, test code, or the executed results.
