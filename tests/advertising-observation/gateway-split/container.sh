#!/usr/bin/env bash
# Run only the local gateway fixture. No repository metadata or host credentials.
set -euo pipefail
test "$#" = 0
root="$(git rev-parse --show-toplevel)"
cd "$root"
base=c69502b70c7d11d26303b910e8df2b8417a4ee8e
test "$(git rev-parse "$base^{tree}")" = ba4b8792c5fbb5a248eb6353ce6042b4551f394b
git merge-base --is-ancestor "$base" HEAD
git diff --exit-code --quiet "$base" HEAD -- . \
  ':!tests/advertising-observation/gateway-split/' \
  ':!tests/advertising-observation/gateway/accountBudget.sql' \
  ':!tests/advertising-observation/gateway/redirectBudget.mjs' \
  ':!tests/advertising-observation/gateway/connection.mjs' \
  ':!tests/advertising-observation/gateway/loopback.mjs' \
  ':!tests/advertising-observation/gateway/firewall.c' \
  ':!tests/advertising-observation/gateway/firewall.mjs' \
  ':!tests/advertising-observation/gateway/gateway.mjs' \
  ':!tests/advertising-observation/sql/fixture.mjs' \
  ':!tests/advertising-server/sql/native-runtime.mjs' \
  ':!.github/workflows/selqiro-gateway-split.yml'
git diff --check "$base" HEAD
umask 077
stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT
mkdir "$stage/build" "$stage/fixture"
git archive "$base" package.json package-lock.json | tar -xf - -C "$stage/build"
chmod 0644 "$stage/build/package.json" "$stage/build/package-lock.json"
git archive HEAD src tests supabase | tar -xpf - -C "$stage/fixture"
# Use the unchanged base image recipe. No source or tokens in the build context.
git show "$base:tests/advertising-observation/gateway-start/Dockerfile" > "$stage/build/Dockerfile"
docker build --target gateway --iidfile "$stage/image" "$stage/build"
opts=(--rm --network none --user node --cap-drop ALL --security-opt no-new-privileges
      --read-only --tmpfs /tmp:rw,exec,nosuid,nodev,size=768m,mode=1777
      --shm-size 256m --pids-limit 256 --memory 2g --ulimit core=0:0)
for tree in tests src supabase; do
  opts+=(--mount "type=bind,src=$stage/fixture/$tree,dst=/test/$tree,readonly")
done
docker run "${opts[@]}" "$(cat "$stage/image")" bash -ec '
  set -euo pipefail
  test "$(id -u)" != 0
  test -r /test/package.json && test -r /test/package-lock.json || exit 1
  test "$(getconf GNU_LIBC_VERSION)" = "glibc 2.41"
  test "$(node --version)" = v24.24.0
  test "$(ls /sys/class/net)" = lo
  echo "CONTAINER_PRECHECK loopback-only nonroot node=24.24.0 glibc=2.41"
  env -i HOME=/tmp LANG=C TZ=UTC PATH=/usr/local/bin:/usr/bin:/bin \
    ADVERTISING_NATIVE_PG_RUNTIME=/opt/driver/node_modules \
    node --test --test-reporter=tap --test-concurrency=1 \
    tests/advertising-observation/gateway-split/split.test.mjs
  test -z "$(find /tmp -maxdepth 1 -name "selqiro-*" -print -quit)"
  echo "DISPOSABLE_STATE_REMOVED"
'
