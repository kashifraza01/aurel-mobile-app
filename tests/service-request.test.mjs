import assert from "node:assert/strict";
import test from "node:test";
import { serviceRequest } from "../src/service-request.ts";

const sleeping = (seconds = "0.001") =>
  new Response(null, { status: 503, headers: { "Retry-After": seconds } });

test("retries a sleeping service once and keeps request settings", async (t) => {
  const init = { method: "GET", signal: new AbortController().signal };
  const request = t.mock.method(globalThis, "fetch", async () => sleeping());
  const response = await serviceRequest("/items", init);
  assert.equal(response.status, 503);
  assert.equal(request.mock.callCount(), 2);
  assert.deepEqual(request.mock.calls[1].arguments, ["/items", init]);
});

test("does not replay writes or wait for invalid or long delays", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async (delay) =>
    sleeping(delay),
  );
  for (const method of ["POST", "PUT", "DELETE"]) {
    await serviceRequest("0.001", { method });
  }
  for (const delay of ["", "16", "unknown"]) {
    await serviceRequest(delay, { method: "GET" });
  }
  assert.equal(request.mock.callCount(), 6);
});

test("aborting a pending delay suppresses the retry", async (t) => {
  const controller = new AbortController();
  const request = t.mock.method(globalThis, "fetch", async () =>
    sleeping("15"),
  );
  const pending = serviceRequest("/items", {
    method: "GET",
    signal: controller.signal,
  });
  await new Promise((resolve) => setImmediate(resolve));
  controller.abort();
  await pending;
  assert.equal(request.mock.callCount(), 1);
});
