#!/usr/bin/env bash
# GitHub Actions only. Mount the exported test inputs, never the checkout,
# host environment, Docker socket or any credentials. Local loopback suffices.
set -euo pipefail
test "$#" = 1
fixture="${RUNNER_TEMP:?}/fixture"
options=(--rm --network none --user node --cap-drop ALL --security-opt no-new-privileges
         --shm-size 512m --pids-limit 512)
for tree in tests src supabase; do
  options+=(--mount "type=bind,src=$fixture/$tree,dst=/test/$tree,readonly")
done
case "$1" in
  gateway)
    docker run "${options[@]}" selqiro-test:gateway bash -ec '
      test "$(id -u)" != 0
      node --version
      getconf GNU_LIBC_VERSION
      node --test --test-reporter=tap --test-concurrency=1 \
        tests/advertising-observation/isolation/isolation.test.mjs \
        tests/advertising-observation/gateway/{egress,firewall}.test.mjs \
        tests/advertising-observation/gateway-start/startup.test.mjs'
    ;;
  chrome|webkit)
    docker run "${options[@]}" selqiro-test:browser \
      node tests/advertising-observation/integrated-browser/check.mjs "$1"
    ;;
  *) exit 2 ;;
esac
