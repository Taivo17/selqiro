#!/bin/bash
# Host driver. No user switching inside the container. Docker sets UID and GID.
set -euo pipefail
test "$#" = 0
cd "$(git rev-parse --show-toplevel)"
base=1254366c666ac3b650d0f9ec8a98b41708d82e0e
scope=tests/advertising-observation
work=$scope/gateway-together
test "$(git rev-parse "$base^{tree}")" = 02066357523d114abfed8d4c107c8205cccad55d
git merge-base --is-ancestor "$base" HEAD
git diff --exit-code --quiet "$base" HEAD -- . \
  ":!$work/" ':!.github/workflows/selqiro-gateway-together.yml'
git diff --check "$base" HEAD
state=$(git status --porcelain --untracked-files=all)
test -z "$state"
runtime=$(git show "$base:$scope/gateway-start/Dockerfile" | awk '/^FROM node@sha256:/ {print $2}')
[[ $runtime =~ ^node@sha256:[0-9a-f]{64}$ ]]
umask 077
stage=$(mktemp -d)
declare -A running
cleanup() {
  local rc=$? cid
  trap - EXIT
  if ((rc!=0)); then
    for role in 12001 12002 12003 12004; do
      if [[ -f "$stage/$role" ]]; then
        echo "Role $role stdout lines=$(wc -l <"$stage/$role")"
        if [[ -n ${running[$role]:-} ]] && ! kill -0 "${running[$role]}" 2>/dev/null; then
          wait "${running[$role]}" || echo "Role $role code=$?"
        fi
      fi
    done
  fi
  if [[ -s "$stage/id" ]]; then
    cid=$(cat "$stage/id")
    if [[ $cid =~ ^[0-9a-f]{64}$ ]]; then docker rm -fv "$cid" >/dev/null || rc=1
    else rc=1; fi
  fi
  rm -rf -- "$stage"
  exit "$rc"
}
trap cleanup EXIT
mkdir "$stage/build"
git archive "HEAD:$scope" gateway/firewall.c gateway-split/opener-guard.c isolation/lockdown.c \
  gateway-startup/{Dockerfile,owner.mjs,build.sh,probe.c,worker.cjs} \
  gateway-together/{start.c,worker.cjs,link.c,transport.cjs,origin.mjs,cert.sh,build.sh} \
  | tar -xf - -C "$stage/build"
git show "$base:src/server/advertising-destination/landing.ts" > "$stage/build/landing.ts"
# Use the known startup image recipe. No new runtime or external dependencies.
cp "$stage/build/gateway-startup/Dockerfile" "$stage/build/Dockerfile"
cat >> "$stage/build/Dockerfile" <<'DOCKER'

USER root
RUN --network=none --mount=type=bind,target=/build bash /build/gateway-together/build.sh /roles
COPY gateway-together/origin.mjs gateway-together/cert.sh /opt/fixture/
RUN --network=none chmod 0444 /opt/fixture/origin.mjs /opt/fixture/cert.sh
USER node
DOCKER
docker build --build-arg "RUNTIME=$runtime" --iidfile "$stage/image" \
  -f "$stage/build/Dockerfile" "$stage/build"
image=$(cat "$stage/image")
[[ $image =~ ^sha256:[0-9a-f]{64}$ ]]
docker run -d --cidfile "$stage/id" --network none --read-only --user 1000:1000 \
  --cap-drop ALL --security-opt no-new-privileges --pids-limit 128 --memory 1g \
  --tmpfs /tmp:rw,noexec,nosuid,nodev,size=384m,mode=1777 --shm-size 128m \
  --ulimit core=0:0 "$image" >/dev/null
cid=$(cat "$stage/id")
[[ $cid =~ ^[0-9a-f]{64}$ ]]
info=$(docker inspect -f '{{.Image}} {{.HostConfig.NetworkMode}} {{.HostConfig.ReadonlyRootfs}}{{range .Mounts}}{{if ne .Type "tmpfs"}} unexpected{{end}}{{end}}' "$cid")
test "$info" = "$image none true"
echo "TOGETHER_CONTAINER $image network=none readonly=true host_mounts=0"
owner() {
  local uid=$1 result
  shift
  result=$(timeout 45 docker exec --user "$uid:$uid" "$cid" /usr/bin/env -i \
    PATH=/usr/local/bin:/usr/bin:/bin LANG=C TZ=UTC HOME=/tmp \
    /usr/local/bin/node /opt/fixture/owner.mjs "$@") || { echo "Owner failed $1"; return 1; }
  test "$result" = OK
}
checks=0
positive() {
  owner 12010 key-check
  owner 1000 db-check "$checks"
  checks=$((checks+1))
}

# Eight paired positive controls, including two while the response is paused.
origin() {
  timeout 8 docker exec --user 12010:12010 "$cid" "$@"
}
test "$(origin bash /opt/fixture/cert.sh)" = OK
owner 1000 db-start
positive
timeout 105 docker exec --user 12010:12010 "$cid" /usr/local/bin/node /opt/fixture/origin.mjs \
  >"$stage/server" 2>"$stage/server.err" &
server=$!
wait_for() {
  local pid=$1 log=$2 line=$3 rc
  for ((i=0;i<200;i++)); do
    if grep -Fqx "$line" "$log"; then return 0; fi
    if ! kill -0 "$pid" 2>/dev/null; then
      rc=0; wait "$pid" || rc=$?
      echo "Stopped before $line code=$rc"; return 1
    fi
    sleep 0.1
  done
  echo "Timed out before $line"; return 1
}
wait_for "$server" "$stage/server" READY
positive
mkfifo "$stage/grant"
exec 9<>"$stage/grant"
for uid in 12001 12002 12003 12004; do
  if [[ $uid == 12001 ]]; then
    timeout 80 docker exec -i --user "$uid:$uid" "$cid" "/roles/$uid/join" \
      <"$stage/grant" 9>&- >"$stage/$uid" 2>"$stage/$uid.err" &
  else
    timeout 80 docker exec --user "$uid:$uid" "$cid" "/roles/$uid/join" \
      9>&- >"$stage/$uid" 2>"$stage/$uid.err" &
  fi
  running[$uid]=$!
done
for uid in 12001 12002 12003 12004; do
  line="PRE uid=$uid gid=$uid extra_fds=0 peers=3 files=EACCES unix=EACCES"
  wait_for "${running[$uid]}" "$stage/$uid" "$line"
  echo "$line"
done
alive() {
  for role in 12001 12002 12003 12004; do
    kill -0 "${running[$role]}" 2>/dev/null || { echo "Role $role stopped early"; return 1; }
  done
  kill -0 "$server"
}
phase() {
  wait_for "${running[12001]}" "$stage/12001" "$1"
  alive
  echo "$1"
}
phase 'ALL_LOCKED roles=4'
positive
printf G >&9
# Wait for the independent origin to confirm the request before auditing.
timeout 15 docker exec --user 12010:12010 "$cid" /bin/sh -ec \
  'until test -f /tmp/key-owner/request; do sleep 0.05; done'
alive
positive
printf M >&9
phase 'IN_FLIGHT roles=4 checked=4'
positive
origin touch /tmp/key-owner/release
phase 'OBSERVED manual_review_required'
positive
printf F >&9
exec 9>&-
for uid in 12001 12002 12003 12004; do
  wait "${running[$uid]}" || { echo "Role $uid failed code=$?"; exit 1; }
done
check_lines() {
  local log=$1; shift
  diff -q <(printf '%s\n' "$@") <(tail -n +2 "$stage/$log") >/dev/null
}
check_lines 12001 'ALL_LOCKED roles=4' 'IN_FLIGHT roles=4 checked=4' \
  'OBSERVED manual_review_required' 'BROKER_PASS checks=3 grants=1 forwarded=1'
check_lines 12002 'OPENER_PASS checks=3 opened=1 transferred=1'
check_lines 12003 'GATEWAY_PASS checks=3 received=1 tls=verified requests=1 pages=1'
# Analyzer writes replies only to the gateway after its preflight.
test "$(wc -l <"$stage/12004")" = 1
for uid in 12001 12002 12003; do tail -n 1 "$stage/$uid"; done
echo 'ANALYZER_PASS checks=3 pages=1 manual_review_required'
positive
origin touch /tmp/key-owner/stop
wait "$server"
check_lines server 'ORIGIN_PASS tcp=1 tls=1 http=1 valid=1'
tail -n 1 "$stage/server"
positive
test "$checks" = 8
owner 1000 db-stop
origin rm /tmp/fixture-ca.pem
owner 12010 key-stop
docker exec --user 1000:1000 "$cid" /bin/sh -ec \
  'test ! -e /tmp/key-owner && test ! -e /tmp/db-owner && test ! -e /tmp/fixture-ca.pem'
docker rm -fv "$cid" >/dev/null
rm "$stage/id"
remaining=$(docker ps --all --no-trunc --filter "id=$cid" --format '{{.ID}}')
test -z "$remaining"
echo "TOGETHER_PASS roles=4 key_checks=8 db_checks=8 unexpected_db_connections=0 container_removed=true"
