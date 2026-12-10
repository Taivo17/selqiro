# Horse creation: one recovery workspace

Prepared 10 December 2026 against `46a5e53a4d56ce2026c765319263c3a54200f593`.
This is a local candidate for review. It has not been applied to the user's Mac,
merged into main or verified in a hosted deployment.

## Observed defect and cause

A fresh `/v2/sell` mount restores the horse publication journal independently of
the editable create draft. The default editable draft is an ordinary listing.
Previously the restored horse action was rendered above the ordinary editor,
while the editor and ordinary publication action were hidden only when the
editable draft itself selected horse mode. The same workspace could therefore
show a retained horse attempt and an unrelated ordinary Publish action.

The browser regression reproduces this with a default ordinary draft and a
retained two-photo horse intent. Before the fix its first completed recovery
assertion fails because a second `Avalda kuulutus` action is present.

## Ownership rule

`ListingCreateIdentityForm` waits for the horse session to exist. An unfinished
or terminal horse operation owns the create workspace until its existing guarded
reset returns the session to editing. During that interval the editable fieldset
is hidden and disabled, and the ordinary publication action is not mounted.

The same permission guards retained editable setters, ordinary location and
currency defaults, and previously captured ordinary photo-preparation callbacks.
The recovery heading uses the retained horse intent. The independent ordinary
draft is not rewritten to imitate that intent. Its text, location, currency and
selected file remain intact when a terminal operation is reset safely.

This change leaves the horse session, persisted journal format, request key,
attempt ID, status/verify transport, reset checks and Storage contracts unchanged.
It neither creates a replacement attempt nor sends a new SOURCE PUT. The separate
SOURCE upload refusal investigation remains open; this UI fix does not establish
or repair that cause. Journal photo descriptors do not prove uploaded photos.

## Local verification

Evidence is in `tests/horse-create-recovery/proof/validation.json`; the copied
browser reports include the actual source input hashes and the final build CSS
hashes. The build log is preserved beside them.

- Before: the fresh-mount browser regression fails with the extra ordinary action
  (`1 !== 0`) on the base application source.
- After: all six Chromium cases pass with the production build's actual CSS.
- Targeted existing tests: 104 pass, 0 fail across creation/reset, publication
  sessions, photo preparation, photo lifecycle and horse location defaults.
- `npm run build`: exit 0 with synthetic public Supabase configuration.
- Independent read-only review: no blocking findings for initial loading,
  synchronous recovery ownership, ordinary draft preservation or retained photo
  callback permissions.

The six browser cases cover first render before effects, held status and restored
intent; Continue on the same verify-only attempt; StrictMode remount; guarded
terminal reset preserving a separate ordinary draft; a newer journal defeating
an older reset; and ordinary editing without a journal followed by a journal
revoking an old photo callback's permission.

The existing orchestration fixture now supplies the checked location selection
required by the current create contract and stubs its new location child. Its
nine creation tests passed on the base application before applying the fix.

## Reproducing the focused browser check

Install the repository's locked dependencies. The runner needs Playwright and a
Chromium executable supplied by the test environment; neither is an application
runtime dependency. All fixture and mock source lives in
`tests/horse-create-recovery/fixture.jsx` and `browser.mjs`. The runner creates a
local temporary bundle and serves only that fixture on an ephemeral loopback port.

Run `node tests/horse-create-recovery/browser.mjs`. Optional environment variables:

| Variable | Purpose |
| --- | --- |
| `SELQIRO_BROWSER_MODULES` | Directory containing the test environment's Playwright package; otherwise normal module resolution is used. |
| `SELQIRO_BROWSER_EXECUTABLE` | Chromium binary; otherwise the Playwright-installed browser is used. |
| `SELQIRO_BROWSER_HELPER` | Optional external Chromium helper module exposing `executablePath` and `args`. |
| `SELQIRO_HORSE_RECOVERY_OUTPUT` | Temporary bundle/report directory outside source files. |
| `SELQIRO_HORSE_RECOVERY_CSS_ROOT` | Built repository root whose `.next/static` CSS should be loaded. |

The observed final run used Chromium 158.0.8127.0 and the completed local build.
Actor/authentication, API responses, policies, defaults, ordinary controller and
lock acquisition are synthetic. React, the form, draft entry, horse hook/session,
actions and child fields are real. External page requests are blocked. The check
does not verify hosted routing, live authentication, real Web Lock contention,
Storage uploads or the production user's publication result.
