# V2 profile announcements

This module implements the announcement owner commands and private image
pipeline. The product decision and future own-content News rule are in
`docs/architecture/profile-announcements-and-own-news-20261212.md`.

## Entry points

- `handler.ts`: same-origin authenticated POST commands. Exact input validation,
  bounded request bodies, captured bearer and a 55-second total deadline.
- `service.ts`: owner list/read and one revision-checked save. Unknown write
  acknowledgements require a separate read; no automatic write replay.
- `upload.ts`: authenticated immutable reservation, isolated native sanitizing,
  one durable service-authorized Storage write, independent byte/hash readback,
  then ready confirmation. This does not publish or attach the photo.
- `media.ts`: private owner previews and published public images. The database
  binding is checked before and after each byte response, including cache hits.
- `publicMediaHandler.ts`: published images at a stable content URL; only the
  original and two fixed variants are available. An optional viewer bearer is
  Auth-verified. Public anonymous images are available only when the post and
  owner are eligible for public reading.
- `maintenance.ts`: opportunistic bounded cleanup after successful save,
  upload or photo verification. Owner reads and previews do not schedule it.
  One run claims at most two immutable objects and confirms absence separately.

`transport.ts` delegates Auth and Storage to the existing bounded media
transport. It defines a closed announcement RPC set. The owner-list response
allows 128 KiB for ten full Unicode posts; other RPC responses keep the 64 KiB
bound. Browser public pages independently use a 128 KiB bound. Raw remote error
text, service credentials and Storage paths never enter the public DTO.

## Media and recovery

The browser prepares supported original files up to 25 MiB. Its prepared input
is at most 2 MiB. `imageCodec.ts` reuses the existing isolated native image
worker to orient, strip metadata and produce a canonical WebP up to 2048 pixels
per edge and 4 MiB. Source and resulting hashes are bound independently.

The real existing private bucket is reused under
`announcements-v1/<identity UUID>/<asset UUID>.webp`. A restrictive SQL policy
closes direct browser access only to that namespace. The old listing SOURCE
upload flow is preserved. Writes use immutable keys and `x-upsert: false`.

A lost Storage or ready acknowledgement can only be reconciled by reading.
A reservation that never obtained bytes is abandoned and later cleaned; it is
not blindly uploaded again to the same key. Saving the final post attaches only
verified ready asset IDs in the selected order. A conflict does not authorize
changing another revision.

Public and owner responses are `private, no-store`. The internal byte cache is
bounded to 8 MiB / 32 entries / 120 seconds and stores no authorization result.
The new paths are traced in `next.config.ts` so the native worker and Sharp are
included in the deployed route bundle.

## Verification and release

`tests/profile-announcements-v1/server.test.cjs` runs the real TypeScript
services and HTTP guards against synthetic transports, plus the real isolated
native image worker. The separate SQL fixture runs the guarded release under
PostgreSQL 17.6 with a nonsuperuser database owner. Client session, owner focus,
picker, transport, public paging and public card tests are in the same suite.

The complete prepared-release evidence is
`docs/continuity/proofs/profile-announcements-20261212/verification.json`.
These are local tests. Live database installation requires the sealed Mac
package's exact baseline, one journaled apply and independent readback before
the tested tree is committed and pushed. Production acceptance is recorded
separately after the matching deployment and user checks.
