'use strict';
// These Node fixtures execute server functions, but do not use Next's module
// resolver. Select the marker package's real empty server entry only. No
// application, transport, authorization or persistence implementation is mocked
// here. The fresh Next build checks the actual client/server import boundary.
const path = require('node:path');
const Module = require('node:module');
const marker = require.resolve('server-only');
const entry = new Module(marker);
entry.filename = marker;
entry.exports = require(path.join(path.dirname(marker), 'empty.js'));
entry.loaded = true;
require.cache[marker] = entry;
