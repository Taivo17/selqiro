# News installation runner

This release targets one reviewed child commit of
`6f10bd2e1a4e6058451f693d84cb0c373069a8fb`, published on
`work/uudised-20261215`. `package.py` reads all payload bytes from that commit,
checks its single parent and exact tree, and creates the sealed
`selqiro-uudised-20261215` package. A branch label alone is insufficient.

## Runtime reuse

Seven modules from `scripts/releases/my_area_management` and five process
supervisor modules from `scripts/releases/profile_announcements` are packaged
unchanged. The packager compares each with the accepted base before sealing.
They retain the current dependency/build symlink checks, source/index checks,
process completion evidence, five-file Supabase CLI 2.117.0 pin and exact
Downloads/Finder report handoff.

`settings.py` defines only this release's constants, fixed application test
files and required routes. The bootstrap binds those constants before importing
the unchanged runtime. The News verification subclass retains the accepted
proof validation methods; its run method provides the new scoped commands and
messages. The new journal has its own private release directory.

## Publication boundary

The runner checks a clean canonical main checkout, approved origin, exact
candidate branch, current runtime state and source bytes before a local fast
forward. Tests, generated handoff and a fresh build precede SQL. Recorded source,
dependency, environment-file metadata and build-output proofs must still match
before every later boundary.

The database sequence is an exact preflight, at most one apply after a durable
intent, then an independent read-only confirmation. Request limits are two
preflights, one apply and two verifications per immutable journal. An unknown
write response can lead only to readback; it never grants another apply. SQL
templates carry exactly one nonce and are bound by the expected contract.

The same candidate is pushed to main only after verified source, build and
database readback. An uncertain push is resolved by reading the remote rather
than resending. A completed invocation returns its existing report without
another runtime inspection, test, build, database query or push. Interrupted
work reuses only checks whose original inputs and outputs still match.

## Offline validation

Run the new release tests with:

```bash
python3 -I -B tests/news/runner.test.py
```

These fixtures use real temporary Git repositories/remotes, actual private
report files and a real supervised child process. The application build and
database responses are explicit synthetic fixtures: the tests do not connect
to the user's Mac, Supabase or GitHub and do not claim a production installation.
SQL native fixtures and real application tests are separate release evidence.
