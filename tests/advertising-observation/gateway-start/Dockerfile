# Only pinned project dependencies and test tools enter the build context.
FROM node@sha256:d1ad65ef0c4244223de9fb5fb5752cf756231585484fd1de67e1d66e156ca4c5 AS gateway
ENV NODE_PATH=/opt/driver/node_modules \
    ADVERTISING_NATIVE_PG_RUNTIME=/opt/driver/node_modules \
    PLAYWRIGHT_BROWSERS_PATH=/opt/browsers
WORKDIR /test
COPY package.json package-lock.json ./
RUN set -eu; test "$(node --version)" = v24.24.0; \
    test "$(getconf GNU_LIBC_VERSION)" = 'glibc 2.41'; \
    npm ci --no-audit --no-fund --ignore-scripts; \
    npm install --prefix /opt/driver --no-audit --no-fund --ignore-scripts \
      playwright-core@1.56.1 pg@8.16.3 @embedded-postgres/linux-x64@17.6.0-beta.15; \
    cd "$NODE_PATH/@embedded-postgres/linux-x64/native/lib"; \
    for n in libicudata libicui18n libicuuc; do \
      test -e "$n.so.60" || ln -s "$n.so.60.2" "$n.so.60"; \
    done; \
    ../bin/postgres --version; \
    install -d -o node -g node -m 0700 /test/receipt-browser-results
USER node

FROM gateway AS browser
USER root
RUN node "$NODE_PATH/playwright-core/cli.js" install --with-deps chrome webkit \
    && test -x /opt/google/chrome/chrome
ENV REVIEW_BROWSER=/opt/google/chrome/chrome
USER node
