#!/bin/bash
# Test-only build. No project checkout, credentials or Docker socket are mounted.
set -euo pipefail
test "$#" = 0
cd "$(git rev-parse --show-toplevel)"
umask 077
base=58c8ca412f1577c7345b7296f3df9b983dc8a214
scope=tests/advertising-observation
work=$scope/gateway-measure
test "$(git rev-parse "$base^{tree}")" = 122c6a367592afc945913531526089ab11f28377
git merge-base --is-ancestor "$base" HEAD
git diff --exit-code --quiet "$base" HEAD -- . ":!$work/" ':!.github/workflows/selqiro-gateway-measure.yml'
git diff --check "$base" HEAD
test -z "$(git status --porcelain --untracked-files=all)"
runtime=$(git show "$base:$scope/gateway-start/Dockerfile" | awk '/^FROM node@sha256:/ {print $2}')
[[ $runtime =~ ^node@sha256:[0-9a-f]{64}$ ]]
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
mkdir "$stage/build"
git archive "HEAD:$scope" gateway/firewall.c gateway-split/opener-guard.c isolation/lockdown.c \
  gateway-startup/{Dockerfile,owner.mjs,build.sh,probe.c,worker.cjs} \
  gateway-together/{start.c,worker.cjs,link.c,transport.cjs,origin.mjs,cert.sh,build.sh} \
  gateway-measure/{meter.c,canary.mjs,waiting.mjs} | tar -xf - -C "$stage/build"
git show "$base:src/server/advertising-destination/landing.ts" > "$stage/build/landing.ts"
# Only change the schedule of the calibration probe in the disposable build.
# Keep the three private-file and Unix probes and all filters intact.
python3 -I - "$stage/build/gateway-together/worker.cjs" <<'PY'
from pathlib import Path
import hashlib,sys
p=Path(sys.argv[1])
if hashlib.sha256(p.read_bytes()).hexdigest()!='35a9b7eb64d51e6ca3ac91a213d188c187658a106ac50cf09ec7d10ae4fb572f':
    raise SystemExit('unexpected worker')
s=p.read_text()
attempt="    await denied({host:'127.0.0.1',family:4,port:5432},'EACCES');\n"
if s.count(attempt)!=1 or s.count('  await start;\n')!=1:
    raise SystemExit('unexpected probe schedule')
p.write_text(s.replace(attempt,'').replace('  await start;\n','  await start;\n'+attempt[2:]))
PY
cp "$stage/build/gateway-startup/Dockerfile" "$stage/build/Dockerfile"
cat >> "$stage/build/Dockerfile" <<'DOCKER'

USER root
RUN apt-get update && apt-get install -y --no-install-recommends strace && rm -rf /var/lib/apt/lists/*
RUN --network=none --mount=type=bind,target=/build bash /build/gateway-together/build.sh /roles && \
    cc -std=c11 -O2 -Wall -Wextra -Werror -fPIE -pie -Wl,-z,now,-z,relro,-z,noexecstack \
    /build/gateway-measure/meter.c -o /opt/meter
COPY gateway-together/origin.mjs gateway-together/cert.sh gateway-measure/canary.mjs gateway-measure/waiting.mjs /opt/fixture/
RUN --network=none chmod 0444 /opt/fixture/* && chmod 0555 /opt/meter
USER node
DOCKER
docker build --build-arg "RUNTIME=$runtime" --iidfile "$stage/image" -f "$stage/build/Dockerfile" "$stage/build"
image=$(cat "$stage/image")
[[ $image =~ ^sha256:[0-9a-f]{64}$ ]]
echo "MEASURE_IMAGE $image"
python3 -I -B "$work/driver.py" "$image"
