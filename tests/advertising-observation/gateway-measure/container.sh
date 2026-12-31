#!/bin/bash
# Test-only build. No project checkout, credentials or Docker socket are mounted.
set -euo pipefail
case "$#:$*" in
  0:) audit=0 ;;
  1:--layers-only) audit=1 ;;
  *) exit 2 ;;
esac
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
if [ "$audit" -eq 1 ]; then
  python3 -IB "$work/test_builder_probe.py"
  python3 -IB "$work/test_layer_origin.py"
  python3 -IB "$work/test_layer_audit.py"
  python3 -IB "$work/test_image_gate.py"
else
python3 -IB "$work/test_calibration.py"
python3 -IB "$work/test_trace_stream.py"
python3 -IB "$work/test_ledger.py"
python3 -IB "$work/test_interfaces.py"
python3 -IB "$work/test_management.py"
python3 -IB "$work/test_runtime_rights.py"
python3 -IB "$work/test_route_policy.py"
python3 -IB "$work/test_inheritance.py"
python3 -IB "$work/test_image_gate.py"
python3 -IB "$work/test_redirect.py"
python3 -IB "$work/test_approval.py"
python3 -IB "$work/test_interruption.py"
python3 -IB "$work/test_review.py"
python3 -IB "$work/test_review_diagnostics.py"
python3 -IB "$work/test_log_guard.py"
python3 -IB "$work/test_cleanup.py"
python3 -IB "$work/test_storage_restart.py"
python3 -IB "$work/test_c2.py"
python3 -IB "$work/test_c3.py"
python3 -IB "$work/test_c4.py"
python3 -IB "$work/test_c5.py"
node -e 'import("./"+process.argv[1]).catch(()=>process.exit(1))' "$work/test_private_log.mjs"
node "$work/test_restart_owner.mjs"
node "$work/test_final_counter.mjs"
fi
runtime=$(git show "$base:$scope/gateway-start/Dockerfile" | awk '/^FROM node@sha256:/ {print $2}')
[[ $runtime =~ ^node@sha256:[0-9a-f]{64}$ ]]
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
mkdir "$stage/build"
git archive "HEAD:$scope" gateway/firewall.c gateway-split/opener-guard.c isolation/lockdown.c \
  gateway-startup/{Dockerfile,owner.mjs,build.sh,probe.c,worker.cjs} \
  gateway-together/{start.c,worker.cjs,link.c,transport.cjs,origin.mjs,cert.sh,build.sh} \
  gateway-measure/{redirect_policy.cjs,redirect_evidence.cjs,test_redirect.cjs} \
  gateway-measure/{final_origin.mjs,final_probe.mjs,final_counter.mjs} \
  gateway-measure/{watch.c,watch_policy.h,watch_identity.h,watch_fds.h,management.h,meter.c,calibration.c,canary.mjs,waiting.mjs,handoff_origin.mjs,tls_origin.mjs,loopback.sh} | tar -xf - -C "$stage/build"
git show "$base:src/server/advertising-destination/landing.ts" > "$stage/build/landing.ts"
git archive "$base" src/server/advertising-destination/policy.ts \
  src/entities/advertising-draft/model/{protocol,reviewDestination,destination}.ts \
  src/entities/advertising-link-safety/model/protocol.ts | tar -xf - -C "$stage/build"
# Pin every instrumented source. Do not change any guard or launcher.
python3 -IB "$work/instrument.py" "$stage/build/gateway-together"
python3 -IB "$work/stage_preflight.py" "$stage/build/gateway-together"
# C4 alone serves both fixed names. Keep the ordinary single-name helper intact.
(
  cd "$stage/build/gateway-together"
  set -C
  sha256sum --check --status <<< 'dfd3a1c835801ad752948307fa9b609813efc144334fe86670aac418f61c1ee6  cert.sh'
  sed 's/subjectAltName=DNS:shop\.example\.com/subjectAltName=DNS:shop.example.com,DNS:other.example.com/' cert.sh > cert_final.sh
  sha256sum --check --status <<< '7e9fa593802c41b36b6e91ebdb0df058797b7601e97bc356223995af9e3b253b  cert_final.sh'
  bash -n cert_final.sh
)
python3 -IB "$work/stage_approval.py" "$stage/build"
for file in direct_receipt.sql direct_binding.sql; do
  git show "HEAD:$work/$file" > "$stage/build/approval/$file"
done
for module in approval admin_access admin_decision pending permit_pair permit_withdrawal restart_owner review_check second_ad distinct_ad shared_url private_log; do
  git show "HEAD:$work/$module.mjs" > "$stage/build/approval/$module.mjs"
done
cp "$stage/build/gateway-startup/Dockerfile" "$stage/build/Dockerfile"
cat >> "$stage/build/Dockerfile" <<'DOCKER'

USER root
COPY --chown=1000:1000 approval/ /opt/approval/
RUN --network=none chown -R 1000:1000 /opt/approval && chmod -R u=rX,go= /opt/approval && \
    node --check /opt/approval/private_log.mjs && \
    node --check /opt/approval/admin_access.mjs && node --check /opt/approval/admin_decision.mjs && \
    node --check /opt/approval/permit_pair.mjs && node --check /opt/approval/permit_withdrawal.mjs && \
    node --check /opt/approval/approval.mjs && node --check /opt/approval/pending.mjs && \
    node --check /opt/approval/second_ad.mjs && node --check /opt/approval/distinct_ad.mjs && \
    node --check /opt/approval/shared_url.mjs && \
    node --check /opt/approval/restart_owner.mjs && node --check /opt/approval/review_check.mjs
RUN --network=none groupadd -g 12011 canary && \
    useradd -u 12011 -g 12011 -M -N -d /nonexistent -s /usr/sbin/nologin canary && \
    groupadd -g 12012 control && \
    useradd -u 12012 -g 12012 -M -N -d /nonexistent -s /usr/sbin/nologin control
RUN --mount=type=tmpfs,target=/tmp apt-get update && apt-get install -y --no-install-recommends \
    strace=6.13+ds-1 iproute2=6.15.0-1 libbpf1=1:1.5.0-3 libmnl0=1.0.5-3 \
    libtirpc-common=1.3.6+ds-1 libtirpc3t64=1.3.6+ds-1 libxtables12=1.8.11-2 \
    libcap2-bin=1:2.75-10+deb13u1+b3 libunwind8=1.8.1-0.1 && \
    rm -rf /var/lib/apt/lists/* && rm -f /var/log/apt/history.log /var/log/apt/term.log \
    /var/log/apt/eipp.log.xz /var/log/dpkg.log /var/log/alternatives.log /var/cache/ldconfig/aux-cache
RUN --network=none --mount=type=tmpfs,target=/tmp --mount=type=bind,target=/build bash /build/gateway-together/build.sh /roles && \
    bash /build/gateway-together/preflight_build.sh /roles && \
    node /build/gateway-measure/redirect_policy.cjs /build /roles/12003/redirect-policy.cjs && \
    chmod 0444 /roles/12003/redirect-policy.cjs && \
    install -m 0444 /build/gateway-measure/redirect_evidence.cjs /roles/12003/ && \
    node --jitless --single-threaded /build/gateway-measure/test_redirect.cjs /roles/12003/redirect-policy.cjs && \
    cc -std=c11 -O2 -Wall -Wextra -Werror -fPIE -pie -Wl,-z,now,-z,relro,-z,noexecstack \
    /build/gateway-measure/meter.c -o /opt/meter && \
    cc -std=c11 -O2 -Wall -Wextra -Werror -fPIE -pie -Wl,-z,now,-z,relro,-z,noexecstack \
    /build/gateway-measure/calibration.c -o /opt/calibration && \
    cc -std=c11 -O2 -Wall -Wextra -Werror -fPIE -pie -Wl,-z,now,-z,relro,-z,noexecstack \
    /build/gateway-measure/watch.c -o /opt/watch
COPY gateway-together/origin.mjs gateway-together/cert.sh gateway-measure/canary.mjs gateway-measure/waiting.mjs gateway-measure/handoff_origin.mjs gateway-measure/tls_origin.mjs gateway-measure/loopback.sh gateway-measure/redirect_evidence.cjs /opt/fixture/
COPY gateway-together/cert_final.sh gateway-measure/final_origin.mjs gateway-measure/final_probe.mjs gateway-measure/final_counter.mjs /opt/fixture/
RUN --network=none node --check /opt/fixture/final_origin.mjs && node --check /opt/fixture/final_probe.mjs && \
    node --check /opt/fixture/final_counter.mjs && chmod 0444 /opt/fixture/* && chmod 0555 /opt/meter /opt/calibration /opt/watch
USER node
DOCKER
context=$(python3 -IB "$work/image_gate.py" "$stage/build") || { echo "$context"; exit 1; }
docker pull "$runtime" >/dev/null
if [ "$audit" -eq 1 ]; then
    python3 -IB "$work/builder_check.py" "$stage" "$context" "$runtime"
    rm -rf -- "$stage"
    test ! -e "$stage" && test ! -L "$stage" || exit 1
    trap - EXIT
    echo "STAGE_REMOVED build_tree=1"
    exit 0
fi
docker build --build-arg "RUNTIME=$runtime" --iidfile "$stage/image" -f "$stage/build/Dockerfile" "$stage/build"
image=$(cat "$stage/image")
[[ $image =~ ^sha256:[0-9a-f]{64}$ ]]
after=$(python3 -IB "$work/image_gate.py" "$stage/build") || { echo "$after"; exit 1; }
test "$after" = "$context"
# The build tree contains only source files. Verify it is gone before
# starting the disposable fixtures and releasing any trial results.
rm -rf -- "$stage"
test ! -e "$stage" && test ! -L "$stage" || exit 1
trap - EXIT
echo "STAGE_REMOVED build_tree=1"
echo "MEASURE_IMAGE $image"
python3 -IB "$work/image_inventory.py" "$image" "$context"
report=$(python3 -I -B "$work/log_guard.py" "$image" "$context") || { echo "$report"; exit 1; }
# A zero exit without complete, unique evidence must also fail the job.
for event in A2_PASS A2_LIVE A3_LIVE INHERIT_LIVE MEASURE_PASS; do
    test "$(grep -c "^$event " <<< "$report")" -eq 1 || { echo "INCOMPLETE_REPORT $event"; exit 1; }
done
printf '%s\n' "$report"
