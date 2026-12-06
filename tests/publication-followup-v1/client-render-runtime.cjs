// Test-only client rendering inside a catalog that also enables react-server.
// Resolve the installed packages' normal entry files explicitly so these client
// component assertions use one coherent React/JSX/SSR instance in either mode.
// This does not change module resolution for server tests or application code.
const path = require('node:path'), Module = require('node:module');
const reactRoot = path.dirname(require.resolve('react/package.json'));
const domRoot = path.dirname(require.resolve('react-dom/package.json'));
const React = require(path.join(reactRoot, 'index.js'));
const originalLoad = Module._load;
let ReactDOM, jsxRuntime, renderToStaticMarkup;
Module._load = function(spec, parent, ...args) {
  if (spec === 'react') return React;
  if (spec === 'react-dom') return ReactDOM;
  return originalLoad.call(this, spec, parent, ...args);
};
try {
  ReactDOM = require(path.join(domRoot, 'index.js'));
  jsxRuntime = require(path.join(reactRoot, 'jsx-runtime.js'));
  ({renderToStaticMarkup} = require(path.join(domRoot, 'server.node.js')));
} finally {Module._load = originalLoad;}
module.exports = {React, jsxRuntime, renderToStaticMarkup};
