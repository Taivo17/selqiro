# Service form state and visible publication feedback

## Accepted evidence

The user's exact 3 December installer report and matching Ready / Production
screenshot establish commit `66754795db9bd780272c301c07c62e9a50db583b` as the
accepted baseline. Service creation and remembered service currency work for
both retained profiles. The user also supplied successful publication summaries.
See `docs/continuity/SERVICE_FORM_RECOVERY_ACCEPTANCE_20261203.json` for the
receipt identity and the limits of that acceptance.

Two interface defects remain in that baseline: a fresh or cleared service form
shows an unsaved-changes warning, and progress moves out of view when publication
starts from the bottom of the form.

## Initial values and user changes

`prefillOfferLocation` creates a real `select` command so the new service receives
the active profile's confirmed locality. The shared `offerLocationDirty` function
compares that command with an empty persisted baseline. That comparison correctly
describes the command's effect, but it does not mean the user edited a fresh form.

The service hook therefore distinguishes new-form interaction from the location
command. An automatic profile default is a clean initial value. A manual country,
place or clear action, and a restored unfinished location, remain unsaved changes.
Existing-service edits continue to compare against their saved owner location.
The shared location model and the submitted command are unchanged.

Clear and next-service reset both the visible form and its interaction state.
The subsequent profile lookup may fill the location without recreating a warning.
The remembered currency is still seeded into both the form and its baseline.
Title, description, photo, price and other deliberate changes retain their normal
dirty-state and leave-page protection.

## Publication feedback at the submit position

The top publication area remains available for recovering an unfinished request
and showing the confirmed result. A compact, noninteractive progress area also
occupies the bottom submit position while the operation is busy. It uses the same
message mapping as the top feedback, so upload, checking and final publication
cannot claim different outcomes. If the result becomes uncertain, the bottom
status remains visible with a link to the existing recovery controls at the top.
Only one of the repeated feedback messages announces through a live status region.

The progress text asks the user to wait and keep the page open until confirmation.
This does not add background upload or publication after closing the browser.
The request-bound server receipt remains the success boundary. Successful create
still shows View service, Edit service and Add another service.

## Preserved contracts

The publication session, immutable request keys, cancellation and reset fencing,
cross-tab reconciliation, actor isolation and strict owner-read rules are not
changed by this UI repair. An uncertain old save is still reconciled before its
data can be discarded. A published result cannot be silently re-created as a new
service. Independent drafts in another tab remain protected.

No account/profile merge, database change, source-image cleanup, provider change
or currency conversion is included. The two retained profiles are not the cause
of the demonstrated false dirty warning.

## Verification

Focused hook and editor-flow tests use a non-null profile locality, rather than
the old fixture's empty default, through initial load, clear, remount and next
service. They also cover manual location clear, a restored location-only draft,
the actual submitted select command, currency persistence and a held publication
response. React DOM rendering checks the passive busy feedback and its live-region
behavior. Existing request and cross-tab tests remain in the focused gate.

The exact final test count, fresh build, lint and browser-compilation outcomes are
recorded in `docs/continuity/CURRENT_STATE.json` and the package proof files.
Deterministic hook execution and server rendering are not browser execution.
A compiled browser fixture is reported as `COMPILED_ONLY` when Chromium is absent.
The user's Mac installation and production acceptance require a new report and
the same new commit's Ready / Production state.
