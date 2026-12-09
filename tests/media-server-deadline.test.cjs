"use strict";
// Fault injection around the real transport and handler; no deployed accounts or Storage.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), ts = require("typescript"), {createHash} = require("node:crypto");
require.extensions[".ts"] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {boundedMediaFetch} = require("../src/server/messaging-media/transport.ts");
const {createMessageImageHandler} = require("../src/server/messaging-media/handler.ts");
const {createMessageImageService} = require("../src/server/messaging-media/service.ts");
const never = () => new Promise(() => {}), turn = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve; const promise = new Promise(done => {resolve = done;}); return {promise, resolve}; }
const config = {appOrigin: "https://messaging-test.vercel.app", projectOrigin: "https://abcdefghijklmnopqrst.supabase.co",
  publicKey: "synthetic-public", serviceKey: "synthetic-service"};
const actor = {expectedUserId: "10000000-0000-0000-0000-000000000001", expectedIdentityId: "20000000-0000-0000-0000-000000000002", conversationId: "38"};
const requestKey = "30000000-0000-0000-0000-000000000003", attachmentId = "40000000-0000-0000-0000-000000000004";
function request(body, signal) { return new Request(config.appOrigin + "/api/v2/message-images/upload", {
  method: "POST", headers: {host: new URL(config.appOrigin).host, origin: config.appOrigin,
    authorization: "Bearer synthetic.user.token", "content-type": "application/json"},
  body: typeof body === "object" && !(body instanceof ReadableStream) ? JSON.stringify(body) : body,
  signal, ...(body instanceof ReadableStream ? {duplex: "half"} : {}),
}); }

test("shared media transport settles a fetch that ignores abort, without a second dispatch", {timeout: 1500}, async () => {
  let calls = 0, operationSignal;
  await assert.rejects(boundedMediaFetch(async (_url, init) => {calls++; operationSignal = init.signal; return never();},
    "https://media.example/upload", {method: "POST"}, 100, undefined, 15), error => error.code === "outcome_unknown");
  assert.equal(calls, 1); assert.equal(operationSignal.aborted, true);
});
test("shared media transport bounds a stalled body, even when cancellation never acknowledges", {timeout: 1500}, async () => {
  let cancelled = 0;
  const body = new ReadableStream({start(c) {c.enqueue(new Uint8Array([1]));}, cancel() {cancelled++; return never();}});
  await assert.rejects(boundedMediaFetch(async () => new Response(body), "https://media.example/read", {}, 100, undefined, 15),
    error => error.code === "outcome_unknown");
  assert.equal(cancelled, 1);
});
test("deadline covers headers and whole streaming body, not a fresh allowance for each chunk", {timeout: 1500}, async () => {
  let interval, cancelled = false;
  const body = new ReadableStream({start(c) {interval = setInterval(() => c.enqueue(new Uint8Array([1])), 4);},
    cancel() {cancelled = true; clearInterval(interval);}});
  try { await assert.rejects(boundedMediaFetch(async () => new Response(body), "https://media.example/read", {}, 10000, undefined, 25),
    error => error.code === "outcome_unknown"); }
  finally {clearInterval(interval);}
  assert.equal(cancelled, true);
});
test("late response is cancelled after timeout and cannot restart reading", {timeout: 1500}, async () => {
  const pending = deferred(); let cancelled = 0;
  await assert.rejects(boundedMediaFetch(() => pending.promise, "https://media.example/read", {}, 100, undefined, 15),
    error => error.code === "outcome_unknown");
  pending.resolve(new Response(new ReadableStream({cancel() {cancelled++;}})));
  await turn(); assert.equal(cancelled, 1);
});
test("caller cancellation settles ignored fetch and pre-cancelled call never dispatches", {timeout: 1500}, async () => {
  let calls = 0; const controller = new AbortController();
  const pending = boundedMediaFetch(async () => {calls++; return never();}, "https://media.example/read", {}, 100, controller.signal);
  await turn(); controller.abort(); await assert.rejects(pending, error => error.code === "aborted");
  await assert.rejects(boundedMediaFetch(async () => {calls++; return new Response();}, "https://media.example/read", {}, 100, controller.signal),
    error => error.code === "aborted");
  assert.equal(calls, 1);
});
test("declared overflow cancels response before consuming bytes and full-size success still returns exact bytes", async () => {
  let cancelled = false;
  await assert.rejects(boundedMediaFetch(async () => new Response(new ReadableStream({cancel() {cancelled = true;}}),
    {headers: {"content-length": "101"}}), "https://media.example/read", {}, 100), error => error.code === "response");
  assert.equal(cancelled, true);
  const result = await boundedMediaFetch(async () => new Response(new Uint8Array([1, 2, 3]), {headers: {"content-length": "3"}}),
    "https://media.example/read", {}, 3);
  assert.deepEqual(result, {status: 200, bytes: new Uint8Array([1, 2, 3])});
});
test("message handler bounds a stalled incoming body before actor or Storage work", {timeout: 1500}, async () => {
  let cancelled = false, guards = 0, operations = 0;
  const service = {upload: async () => {operations++;}, read: async () => {operations++;}, cancel: async () => {operations++;}};
  const handler = createMessageImageHandler(config, {service, actorGuard: async () => {guards++;}, deadlineMs: 15});
  const body = new ReadableStream({start(c) {c.enqueue(new TextEncoder().encode('{"expectedUserId":'));},
    cancel() {cancelled = true; return never();}});
  const response = await handler(request(body), "upload");
  assert.equal(response.status, 503); assert.deepEqual(await response.json(), {error: "outcome_unknown"});
  assert.equal(cancelled, true); assert.equal(guards, 0); assert.equal(operations, 0);
});
test("late actor guard completion cannot launch the message operation after deadline", {timeout: 1500}, async () => {
  const pending = deferred(); let operations = 0, signal;
  const service = {upload: async () => {operations++;}, read: async () => {operations++;}, cancel: async () => {operations++;}};
  const handler = createMessageImageHandler(config, {service, deadlineMs: 15,
    actorGuard: async (_config, _token, _user, receivedSignal) => {signal = receivedSignal; return pending.promise;}});
  const response = await handler(request(actor), "upload");
  assert.equal(response.status, 503); assert.equal(signal.aborted, true);
  pending.resolve(); await turn(); assert.equal(operations, 0);
});
test("message handler bounds noncooperative service and preserves unknown result without redispatch", {timeout: 1500}, async () => {
  let operations = 0, signal;
  const service = {upload: async (_token, _input, receivedSignal) => {operations++; signal = receivedSignal; return never();},
    read: async () => new Uint8Array([1]), cancel: async () => ({})};
  const handler = createMessageImageHandler(config, {service, actorGuard: async () => {}, deadlineMs: 15});
  const response = await handler(request(actor), "upload");
  assert.equal(response.status, 503); assert.deepEqual(await response.json(), {error: "outcome_unknown"});
  assert.equal(operations, 1); assert.equal(signal.aborted, true);
});
test("late canonical image result cannot claim or write Storage after handler timeout", {timeout: 1500}, async () => {
  const pending = deferred(), calls = [], source = Buffer.from([1, 2, 3]);
  const sourceSha256 = createHash("sha256").update(source).digest("hex");
  const command = {...actor, requestKey, imageBase64: source.toString("base64"), sourceSha256, sourceBytes: source.length, sourceMime: "image/webp"};
  const transport = {authenticate: async () => {calls.push("auth");}, rpc: async (name) => {
    calls.push(name); assert.equal(name, "reserve_my_message_photo_v2");
    return {schema_version: 2, actor_user_id: actor.expectedUserId, identity_id: actor.expectedIdentityId,
      conversation_id: actor.conversationId, request_key: requestKey, attachment_id: attachmentId, state: "reserved",
      source_sha256: sourceSha256, source_bytes: source.length, source_mime: "image/webp"};
  }, writeObject: async () => {calls.push("write");}, readObject: async () => {calls.push("read");}, deleteObject: async () => {calls.push("delete");}};
  const service = createMessageImageService(config, {transport, canonicalize: () => pending.promise, maintenance: async () => {calls.push("maintenance");}});
  const handler = createMessageImageHandler(config, {service, actorGuard: async () => {}, deadlineMs: 15});
  const response = await handler(request(command), "upload"); assert.equal(response.status, 503);
  pending.resolve({bytes: new Uint8Array(source), sha256: sourceSha256, width: 1, height: 1});
  await turn(); assert.deepEqual(calls, ["auth", "reserve_my_message_photo_v2"]);
});
test("aborted request returns bounded error and never starts actor/service work", {timeout: 1500}, async () => {
  let calls = 0; const controller = new AbortController(); controller.abort();
  const handler = createMessageImageHandler(config, {deadlineMs: 15, actorGuard: async () => {calls++;},
    service: {upload: async () => {calls++;}, read: async () => {calls++;}, cancel: async () => {calls++;}}});
  const response = await handler(request(actor, controller.signal), "upload");
  assert.equal(response.status, 503); assert.deepEqual(await response.json(), {error: "aborted"}); assert.equal(calls, 0);
});
