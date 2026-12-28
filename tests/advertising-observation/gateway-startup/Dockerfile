# Build with exactly the runtime digest from gateway-start. No host mounts at runtime.
ARG RUNTIME
FROM ${RUNTIME} AS builder
WORKDIR /build
RUN set -eu; test "$(node --version)" = v24.24.0; \
    test "$(getconf GNU_LIBC_VERSION)" = 'glibc 2.41'; \
    npm install --prefix /opt/driver --no-audit --no-fund --ignore-scripts \
      pg@8.16.3 @embedded-postgres/linux-x64@17.6.0-beta.15; \
    cd /opt/driver/node_modules/@embedded-postgres/linux-x64/native/lib; \
    for n in libicudata libicui18n libicuuc; do \
      test -e "$n.so.60" || ln -s "$n.so.60.2" "$n.so.60"; \
    done; ../bin/postgres --version; ../bin/pg_ctl --version; ../bin/initdb --version
COPY gateway/firewall.c gateway/
COPY gateway-split/opener-guard.c gateway-split/
COPY isolation/lockdown.c isolation/
COPY gateway-startup/build.sh gateway-startup/probe.c gateway-startup/worker.cjs gateway-startup/
RUN --network=none bash gateway-startup/build.sh /roles

FROM ${RUNTIME}
COPY --from=builder /opt/driver/node_modules /opt/driver/node_modules
COPY --from=builder /roles /roles
COPY gateway-startup/owner.mjs /opt/fixture/owner.mjs
RUN --network=none set -eu; test "$(id -u node):$(id -g node)" = "1000:1000"; \
    for pair in broker:12001 opener:12002 gateway:12003 analyzer:12004 keyowner:12010; do \
      role="${pair%:*}"; uid="${pair#*:}"; \
      groupadd -g "$uid" "$role"; useradd -u "$uid" -g "$uid" -M -N -s /usr/sbin/nologin "$role"; \
      if [ "$uid" != 12010 ]; then \
        chgrp "$uid" "/roles/$uid"; chmod 0550 "/roles/$uid"; \
        chmod 0555 "/roles/$uid/start"; chmod 0444 "/roles/$uid/worker.cjs"; \
      fi; \
    done; chmod 0555 /roles/12002/guard; \
    chgrp 1000 /opt/driver; chmod 0550 /opt/driver; chmod 0444 /opt/fixture/owner.mjs
USER node
ENTRYPOINT ["/usr/bin/sleep","300"]
