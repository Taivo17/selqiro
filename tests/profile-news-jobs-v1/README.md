# Native Jobs in News database checks

These tests use an isolated PostgreSQL 17.6 instance with synthetic accounts.
They make no hosted database requests. Run them on Linux x86_64 as a non-root
user, with Node.js, Python 3 and the project's normal test dependencies installed.
The TypeScript protocol checks use the project's installed TypeScript package.

Install the native test runtime outside the application repository:

```bash
profile_news_runtime="$(mktemp -d /tmp/selqiro-news-runtime.XXXXXX)"
npm install --prefix "$profile_news_runtime" --no-save --package-lock=false \
  @embedded-postgres/linux-x64@17.6.0-beta.15 pg@8.16.3
export PROFILE_NEWS_PG_RUNTIME="$profile_news_runtime/node_modules"
```

This does not change the application's `package.json` or lockfile.
`PROFILE_NEWS_PG_RUNTIME` must name the absolute **node_modules directory** that
contains those two packages. If it is unset, the runners look in the repository's
`node_modules` directory.

Run from the repository root:

```bash
node tests/profile-news-jobs-v1/native.mjs
node tests/profile-news-jobs-v1/release.mjs
```

The first command checks reader behavior, transaction snapshots, backfill and
the actual TypeScript wire parsers; it writes `native-proof.json`. The second
checks the guarded installation and metadata changes, regenerates the local
release catalogs/envelopes, and writes `release-proof.json`.

Each runner creates its own temporary database directory and shuts its server
down in a `finally` block. Local TCP ports 26527 and 26528 must be available.
Database fixture measurements are not hosted performance guarantees.

The behavioral suite checks job receipts, original publication time, scopes, remote/employment/task inclusion, independent preview/page limits, live visibility, owner transfer, current managed logos, Unicode truncation and actual TypeScript parser compatibility. The release suite independently verifies accepted job body/callable metadata before exact definition pins, retains the complete v1/v2 News surface except the intentional publisher helper change, and exercises the actual guarded envelopes.
