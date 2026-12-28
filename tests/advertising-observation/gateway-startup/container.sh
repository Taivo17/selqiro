#!/bin/bash
# Host driver. No user switching inside the container. Docker sets UID and GID.
set -euo pipefail
test "$#" = 0
cd "$(git rev-parse --show-toplevel)"
base=9159529948b83681a364446766dd0aaa91e70ee3
scope=tests/advertising-observation
work=$scope/gateway-startup
test "$(git rev-parse "$base^{tree}")" = 0a05c0e375d7412b11556bc748d1257f7e90f1be
git merge-base --is-ancestor "$base" HEAD
git diff --exit-code --quiet "$base" HEAD -- . \
  ":!$work/" ':!.github/workflows/selqiro-gateway-startup.yml'
git diff --check "$base" HEAD
state=$(git status --porcelain --untracked-files=all)
test -z "$state"
runtime=$(git show "$base:$scope/gateway-start/Dockerfile" | awk '/^FROM node@sha256:/ {print $2}')
[[ $runtime =~ ^node@sha256:[0-9a-f]{64}$ ]]
umask 077
stage=$(mktemp -d)
cleanup() {
  local rc=$? cid
  trap - EXIT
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
  gateway-startup/{Dockerfile,owner.mjs,build.sh,probe.c,worker.cjs} | tar -xf - -C "$stage/build"
docker build --build-arg "RUNTIME=$runtime" --iidfile "$stage/image" \
  -f "$stage/build/gateway-startup/Dockerfile" "$stage/build"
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
echo "STARTUP_CONTAINER $image network=none readonly=true host_mounts=0"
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
owner 12010 key-start
owner 1000 db-start
for uid in 12001 12002 12003 12004; do
  positive
  report=$(timeout 12 docker exec --user "$uid:$uid" "$cid" "/roles/$uid/start") || {
    code=$?; echo "Role $uid failed code=$code"; exit 1
  }
  before="PRE uid=$uid gid=$uid extra_fds=0 peers=3 files=EACCES unix=EACCES"
  after="POST files=EPERM unix=EPERM"
  if [[ $uid == 12002 ]]; then after="POST files=ERR_ACCESS_DENIED unix=EPERM tcp=EACCES"; fi
  test "$report" = "$before"$'\n'"$after"
  positive
  echo "ROLE_PASS $before $after controls=before+after"
done
test "$checks" = 8
owner 1000 db-stop
owner 12010 key-stop
docker exec --user 1000:1000 "$cid" /bin/sh -ec 'test ! -e /tmp/key-owner && test ! -e /tmp/db-owner'
docker rm -fv "$cid" >/dev/null
rm "$stage/id"
remaining=$(docker ps --all --no-trunc --filter "id=$cid" --format '{{.ID}}')
test -z "$remaining"
echo "STARTUP_PASS roles=4 key_checks=8 db_checks=8 unexpected_db_connections=0 container_removed=true"
