# Horse SOURCE failure recovery checks

These checks document the existing recovery behavior after a SOURCE multipart
PUT receives `403 AccessDenied`. They do not change the upload protocol or any
application source.

## Checked result

The recorded run passes all seven focused tests. Two successive resumptions
with the original photos keep the original attempt and exact journal, and make
zero additional PUT requests. An open SOURCE session without a recorded part
stays pending both before and after the signing window expires. Fixing the
Storage policy therefore does not cause this old dispatched attempt to upload
again.

An unconfirmed cancellation remains unknown. It cannot reset the original
session or reopen editing. A confirmed cancellation closes the old operation
while retaining its journal; clearing that journal requires an explicit reset.

The existing server draft can be opened in its owner editor. The focused editor
test loads the saved title and description, accepts two new photos, prepares
with the existing offer ID and revision, publishes and validates a synthetic
owner readback with the same ID, the original text and two images. For a draft,
the actual action label is `Avalda kuulutus`.

## Recovery instruction after the repair is verified in Production

1. In the same active identity, open the old interrupted operation and select
   **Katkesta toiming**.
2. Wait until the operation is confirmed cancelled. If the result remains
   unknown, use **Kontrolli salvestatud tulemust** and resolve that original
   operation before starting the edit flow.
3. Go to **Minu ala**, find the existing **Mustand**, and select **Muuda**.
4. The saved fields load into the existing draft editor. Select **Lisa fotosid**,
   choose the photos again, complete any displayed publication confirmations,
   and select **Avalda kuulutus**.

`Tagasi vormi`, resetting the create form, clearing browser storage and creating
a replacement listing are not prerequisites. The create journal is scoped to
`create`; the owner editor journal is scoped to the existing offer ID. The old
cancelled create journal can remain. A confirmed cancellation is the prerequisite
for this recovery instruction; a button click alone is not confirmation.

## Run

Run from the repository root with its already installed locked dependencies:

```sh
node --conditions=react-server --test --test-reporter=tap tests/horse-source-recovery/existing-draft-edit.test.cjs tests/horse-source-recovery/verify-only.test.cjs
```

The `react-server` export condition allows this Node harness to load the real
server module which imports `server-only`. No dependency is added. The exact
ordered test catalog and the combined command for the nine existing
`horse-create-next-listing` checks are in `all_tests.json`.

Set `SELQIRO_HORSE_SOURCE_RECOVERY_OUTPUT` to the current run's private report
directory to collect the two generated JSON reports. By default they are
written outside the repository in `../checks/horse-source-recovery`; committed
proof files are never overwritten by a test run.

## Evidence boundaries

- The session tests execute the real horse controller, SOURCE PUT client, HTTP
  decoder and multipart state machine. Auth, network responses, persistence,
  photo preparation and Storage are synthetic.
- The owner editor test adapts the repository's existing orchestration harness
  in memory. Application source is loaded unchanged. Child field/gallery/policy
  components, the React lifecycle, Auth, location, HTTP/Storage and persistence
  are synthetic. This is not a browser or hosted upload test.
- The saved SQL review checks the exact cancellation and close bodies, plus the
  latest confirmation-reuse prepare/publish overrides and their byte-identical
  generated bundles. Cancellation closes private state and schedules cleanup;
  it does not delete the public horse draft. Preparing with an existing offer
  uses that row, and publishing changes its draft status to published. This is
  a static source review, not execution against a live database.
- The publish SQL may remove old image rows explicitly omitted from gallery
  intent. The recovery case here begins with an empty server gallery. The
  review does not claim all image-edit paths are deletion-free.
- No real database operation, row deletion or hosted upload was performed by
  these tests. Production publication success still requires the actual user
  flow after the policy repair.

`proof/` holds the recorded TAP, per-suite source hashes, SQL source review and
aggregate validation manifest. A source dependency hash includes files behind
mocked boundaries and is not a claim that every hashed module executed.
