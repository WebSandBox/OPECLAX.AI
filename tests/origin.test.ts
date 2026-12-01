import test from "node:test";
import assert from "node:assert/strict";
import { clientIpFromHeaders, isAllowedOrigin } from "../lib/origin";

test("same-origin requests accept the active Preview host even when APP_ORIGIN is stale", () => {
  assert.equal(
    isAllowedOrigin(
      "https://preview-branch.example.workers.dev/api/auth/login",
      "https://preview-branch.example.workers.dev",
      "https://old-preview.example.workers.dev"
    ),
    true
  );
});

test("same-origin requests retain the configured canonical origin", () => {
  assert.equal(
    isAllowedOrigin(
      "https://preview-branch.example.workers.dev/api/auth/login",
      "https://app.example.com",
      "https://app.example.com/"
    ),
    true
  );
});

test("cross-origin requests are rejected", () => {
  assert.equal(
    isAllowedOrigin(
      "https://preview-branch.example.workers.dev/api/auth/login",
      "https://attacker.example",
      "https://app.example.com"
    ),
    false
  );
});

test("malformed configured origins do not block the active same-origin host", () => {
  assert.equal(
    isAllowedOrigin(
      "https://preview-branch.example.workers.dev/api/auth/login",
      "https://preview-branch.example.workers.dev",
      "not a URL"
    ),
    true
  );
});

test("requests without an Origin header remain supported for non-browser clients", () => {
  assert.equal(isAllowedOrigin("https://app.example.com/api/health", null), true);
});

test("malformed request URLs fail closed when an Origin header is present", () => {
  assert.equal(isAllowedOrigin("not a URL", "https://app.example.com"), false);
});

test("Cloudflare's edge IP takes precedence over client-forwarded headers", () => {
  const headers = new Headers({
    "cf-connecting-ip": "198.51.100.23",
    "x-forwarded-for": "203.0.113.77, 192.0.2.8"
  });
  assert.equal(clientIpFromHeaders(headers), "198.51.100.23");
});

test("forwarded IP is used as a fallback outside Cloudflare", () => {
  const headers = new Headers({ "x-forwarded-for": "203.0.113.77, 192.0.2.8" });
  assert.equal(clientIpFromHeaders(headers), "203.0.113.77");
});

test("missing client IP headers use a stable fallback", () => {
  assert.equal(clientIpFromHeaders(new Headers()), "unknown");
});
