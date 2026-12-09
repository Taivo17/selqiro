"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

test("table privilege receipts reject drift and preserve application authority", { timeout: 60000 }, () => {
  // Run the real dependency-free receipt rejection suite on the user's Mac.
  // Disposable PostgreSQL execution is separate preparation evidence and is
  // not replaced by this parser/contract regression check.
  const result = spawnSync("python3", [
    "-I", "-B", "tests/table-privilege-repair-v1/receipt_contract_test.py",
  ], {
    cwd: path.resolve(__dirname, ".."),
    encoding: "utf8",
    timeout: 45000,
    maxBuffer: 2 * 1024 * 1024,
  });
  const output = (result.stdout || "") + (result.stderr || "");
  assert.ifError(result.error);
  assert.equal(result.signal, null, output);
  assert.equal(result.status, 0, output);
  assert.match(output, /\bRan 26 tests in [\d.]+s\b/, output);
  assert.match(output, /^OK\s*$/m, output);
  assert.doesNotMatch(output, /\b(?:FAILED|skipped=|expected failures=|unexpected successes=)/, output);
});
