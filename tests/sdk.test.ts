import test from "node:test";
import assert from "node:assert/strict";
import { OpeclaxApiError, OpeclaxClient } from "../sdk/typescript/src/index";

test("SDK attaches bearer credentials and serializes Echo requests", async () => {
  let seenUrl = "";
  let seenAuthorization = "";
  let seenBody = "";
  const client = new OpeclaxClient({
    baseUrl: "https://preview.example/",
    apiKey: "okk_live_test_key",
    fetch: async (input, init) => {
      seenUrl = String(input);
      seenAuthorization = new Headers(init?.headers).get("authorization") ?? "";
      seenBody = String(init?.body ?? "");
      return new Response(JSON.stringify({
        data: { echo: "hello", receivedAt: "2026-12-02T00:00:00.000Z" },
        meta: { requestId: "req_test", rateLimit: { limit: 60, remaining: 59, resetAt: "2026-12-02T00:01:00.000Z" } }
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
  });

  const result = await client.echo({ message: "hello" });
  assert.equal(seenUrl, "https://preview.example/api/v1/echo");
  assert.equal(seenAuthorization, "Bearer okk_live_test_key");
  assert.deepEqual(JSON.parse(seenBody), { message: "hello" });
  assert.equal(result.data.echo, "hello");
});

test("SDK exposes structured API errors and request IDs", async () => {
  const client = new OpeclaxClient({
    baseUrl: "https://preview.example",
    fetch: async () => new Response(JSON.stringify({
      error: { code: "INSUFFICIENT_SCOPE", message: "Missing echo:write" }
    }), { status: 403, headers: { "content-type": "application/json", "x-request-id": "req_denied" } })
  });
  await assert.rejects(
    () => client.echo({ message: "denied" }),
    (error: unknown) => error instanceof OpeclaxApiError
      && error.status === 403
      && error.code === "INSUFFICIENT_SCOPE"
      && error.requestId === "req_denied"
  );
});
