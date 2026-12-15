# Mobile layout release adapter

This package targets one reviewed child commit of
`cbf82d43a378e29ca8c94cd5f431bb838b2d01e6` on
`work/telefoni-vaade-20261215`. The packager reads every payload byte from that
committed tree, verifies the exact single parent and fixed verification scope,
then embeds the manifest SHA-256 in `uuenda.py`.

Six modules from `scripts/releases/my_area_management` and five process
supervisor modules from `scripts/releases/profile_announcements` are packaged
byte-for-byte, compared with the accepted base. Explicit release constants are
bound before those modules import them. Their source/index, dependency, build
output, process completion and private report guards remain intact. There is
no database module, SQL payload, CLI pin, dependency installer or migration in
this release.

The Mac runner uses `~/selqiro` and requires `--publish`. It checks the clean
canonical main checkout and approved origin, fetches the exact candidate once,
fast-forwards to it, then runs the four fixed application test files, generated
handoff check and one fresh Next build. Input and output proof must continue to
match before the exact candidate can be pushed to main. An uncertain push is
resolved by remote readback; it is never resent automatically.

The separate private append-only journal retains the mature checkpoint, lock,
cursor and failure handling. A completed invocation returns its existing
verified report. Downloads receives a new exclusive report copy, and Finder
selects exactly the path printed after `SAADA SEE FAIL:`. Vercel deployment and
real device acceptance remain separate observations.

## Offline validation

```bash
python3 -I -B tests/mobile-layout/runner.test.py
```

These tests use synthetic committed blobs and mocked Git/process boundaries.
Package archives and private journal/report files are real temporary files.
They never change a Git repository, contact hosted services or claim a Mac
installation or production deployment.
