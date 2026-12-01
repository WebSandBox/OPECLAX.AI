import test from "node:test";
import assert from "node:assert/strict";
import { executeUnifiedAI, getProviderAdapter, listProviderAdapters } from "../lib/ai/remote";

const env = {
  OPCLAX_AI_ENABLED: "true",
  OPENAI_API_KEY: "openai-test-secret",
  ANTHROPIC_API_KEY: "anthropic-test-secret"
};

test("provider adapters isolate endpoint, credential and request serialization", () => {
  const openai = getProviderAdapter("openai");
  const claude = getProviderAdapter("claude");
  assert.match(openai.endpoint, /api\.openai\.com/);
  assert.match(claude.endpoint, /api\.anthropic\.com/);
  assert.equal(openai.credential(env), "openai-test-secret");
  assert.equal(claude.credential(env), "anthropic-test-secret");
  assert.ok(listProviderAdapters().includes("codex"));

  const request = claude.request({
    apiKey: "claude-secret",
    model: "claude-test",
    prompt: "hello",
    system: "be concise",
    signal: AbortSignal.timeout(1000),
    env
  });
  assert.equal(new Headers(request.headers).get("x-api-key"), "claude-secret");
  const body = JSON.parse(String(request.body));
  assert.equal(body.model, "claude-test");
  assert.equal(body.system, "be concise");
});

test("automatic routing falls back between independent provider adapters", async () => {
  const calls: string[] = [];
  const fetcher: typeof fetch = async (input) => {
    const url = String(input);
    calls.push(url);
    if (url.includes("api.openai.com")) return new Response("{}", { status: 429 });
    return new Response(JSON.stringify({ content: [{ type: "text", text: "claude fallback output" }] }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };
  const result = await executeUnifiedAI(
    { provider: "auto", task: "chat", prompt: "Explain adapter architecture" },
    { env, fetcher }
  );
  assert.equal(result.provider, "claude");
  assert.equal(result.fallbackFrom, "openai");
  assert.equal(result.output, "claude fallback output");
  assert.equal(calls.length, 2);
});

test("explicit provider selection does not silently switch providers", async () => {
  let calls = 0;
  const fetcher: typeof fetch = async () => {
    calls += 1;
    return new Response("{}", { status: 401 });
  };
  await assert.rejects(() => executeUnifiedAI(
    { provider: "openai", task: "chat", prompt: "Do not fallback" },
    { env, fetcher }
  ));
  assert.equal(calls, 1);
});
