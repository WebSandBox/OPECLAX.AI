import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";

const baseUrl = process.env.PREVIEW_BASE_URL;
const origin = process.env.APP_ORIGIN;
const email = process.env.PREVIEW_E2E_EMAIL;
const password = process.env.PREVIEW_E2E_PASSWORD;

if (!baseUrl || !origin || !email || !password) {
  throw new Error("Missing Preview E2E environment configuration");
}

const base = baseUrl.replace(/\/$/, "");
let cookie = "";
let userId = "";
let keyId = "";
let scopedKeyId = "";
let limitedKeyId = "";
let testsPassed = false;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function record(name, detail = "PASS") {
  console.log(`E2E ${name}: ${detail}`);
}

async function request(path, { method = "GET", body, bearer, useCookie = true } = {}) {
  const headers = new Headers({ accept: "application/json" });
  if (["POST", "DELETE", "PATCH"].includes(method)) headers.set("origin", origin);
  if (body !== undefined) headers.set("content-type", "application/json");
  if (useCookie && cookie) headers.set("cookie", cookie);
  if (bearer) headers.set("authorization", `Bearer ${bearer}`);
  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual"
  });
  const setCookie = response.headers.getSetCookie?.() ?? [];
  const sessionCookie = setCookie.find((value) => value.startsWith("okk_session="));
  if (sessionCookie) cookie = sessionCookie.split(";", 1)[0];
  const text = await response.text();
  let json;
  try { json = text ? JSON.parse(text) : {}; } catch { throw new Error(`${method} ${path} returned non-JSON HTTP ${response.status}`); }
  return { response, json };
}

async function expectStatus(path, options, expected) {
  const result = await request(path, options);
  assert(result.response.status === expected, `${options?.method ?? "GET"} ${path}: expected HTTP ${expected}, got ${result.response.status}: ${JSON.stringify(result.json)}`);
  return result;
}

try {
  const registered = await expectStatus("/api/auth/register", {
    method: "POST",
    useCookie: false,
    body: { email, password, name: "Disposable Preview E2E" }
  }, 201);
  userId = registered.json.user?.id ?? "";
  assert(userId && registered.json.user.email === email, "Registration response did not include the expected test user");
  assert(cookie.startsWith("okk_session="), "Registration did not set the session cookie");
  record("registration", "HTTP 201 + session cookie");

  const meAfterRegister = await expectStatus("/api/auth/me", {}, 200);
  assert(meAfterRegister.json.user?.id === userId, "Registration session did not resolve to the created user");
  record("session after registration");

  cookie = "";
  const badLogin = await expectStatus("/api/auth/login", {
    method: "POST", useCookie: false,
    body: { email, password: password + "-incorrect" }
  }, 401);
  assert(badLogin.json.error?.message === "Invalid email or password", "Invalid credentials did not return a generic authentication error");
  record("invalid login", "HTTP 401");

  const loggedIn = await expectStatus("/api/auth/login", {
    method: "POST",
    useCookie: false,
    body: { email, password }
  }, 200);
  assert(loggedIn.json.user?.id === userId && cookie.startsWith("okk_session="), "Login did not return the expected user and session cookie");
  record("login", "HTTP 200 + session cookie");

  const meAfterLogin = await expectStatus("/api/auth/me", {}, 200);
  assert(meAfterLogin.json.user?.id === userId, "Login session did not resolve to the created user");
  record("session after login");

  const emptyKeys = await expectStatus("/api/keys", {}, 200);
  assert(Array.isArray(emptyKeys.json.keys) && emptyKeys.json.keys.length === 0, "New test account should have no API keys");
  record("API key list before creation");

  const created = await expectStatus("/api/keys", {
    method: "POST",
    body: { name: "Disposable Preview E2E", scopes: ["echo:write"] }
  }, 201);
  const rawKey = created.json.apiKey;
  keyId = created.json.key?.id ?? "";
  assert(typeof rawKey === "string" && rawKey.startsWith("okk_live_") && keyId, "API key creation response is incomplete");
  record("API key creation", "HTTP 201; raw key withheld");

  const listed = await expectStatus("/api/keys", {}, 200);
  const listedKey = listed.json.keys?.find((item) => item.id === keyId);
  assert(listedKey && listedKey.revokedAt === null, "Created API key was not listed as active");
  record("API key list after creation");

  const scoped = await expectStatus("/api/keys", {
    method: "POST",
    body: { name: "Scope restriction E2E", scopes: ["ai:execute"] }
  }, 201);
  const scopedRawKey = scoped.json.apiKey;
  scopedKeyId = scoped.json.key?.id ?? "";
  assert(typeof scopedRawKey === "string" && scopedKeyId, "Scoped API key creation failed");
  const forbiddenScope = await expectStatus("/api/v1/echo", {
    method: "POST", useCookie: false, bearer: scopedRawKey,
    body: { message: "must-be-denied-by-scope" }
  }, 403);
  assert(forbiddenScope.json.error?.code === "INSUFFICIENT_SCOPE", "API key without echo:write was not rejected");
  record("least-privilege scope enforcement", "HTTP 403");

  const gatewayStatus = await expectStatus("/api/ai/gateway", {}, 200);
  let providerFailureRecorded = false;
  if (gatewayStatus.json.enabled === false) {
    await expectStatus("/api/ai/gateway", {
      method: "POST", useCookie: false, bearer: scopedRawKey,
      body: { prompt: "Preview-only provider failure metering check" }
    }, 503);
    providerFailureRecorded = true;
    record("disabled AI provider metering", "HTTP 503 without external provider invocation");
  } else {
    record("AI provider E2E", "SKIPPED because remote execution is enabled; no billable provider call was made");
  }

  const invalidPayload = await expectStatus("/api/v1/echo", {
    method: "POST", useCookie: false, bearer: rawKey, body: { message: "" }
  }, 400);
  assert(invalidPayload.json.error?.code === "INVALID_ARGUMENT", "Invalid Echo payload was not rejected");
  record("invalid API payload", "HTTP 400");

  const limitedKey = await expectStatus("/api/keys", {
    method: "POST",
    body: { name: "Rate limit E2E", scopes: ["echo:write"], rateLimitPerMinute: 1 }
  }, 201);
  const limitedRawKey = limitedKey.json.apiKey;
  limitedKeyId = limitedKey.json.key?.id ?? "";
  assert(limitedKeyId && limitedKey.json.key?.rateLimitPerMinute === 1, "Low rate limit was not persisted");
  await expectStatus("/api/v1/echo", { method: "POST", useCookie: false, bearer: limitedRawKey, body: { message: "first-request" } }, 200);
  const limitedResponse = await expectStatus("/api/v1/echo", { method: "POST", useCookie: false, bearer: limitedRawKey, body: { message: "second-request" } }, 429);
  assert(limitedResponse.json.error?.code === "RATE_LIMITED", "Rate limited request did not return RATE_LIMITED");
  record("API key rate limit", "HTTP 429 after configured one-request quota");

  const message = `preview-e2e-${randomUUID()}`;
  const echoed = await expectStatus("/api/v1/echo", {
    method: "POST",
    useCookie: false,
    bearer: rawKey,
    body: { message }
  }, 200);
  assert(echoed.json.data?.echo === message && echoed.json.meta?.requestId, "Echo API response did not match the sent message");
  record("Echo API with valid key", "HTTP 200 + matching payload");

  await expectStatus(`/api/keys/${encodeURIComponent(keyId)}`, { method: "DELETE" }, 200);
  record("API key revocation", "HTTP 200");

  const revokedEcho = await expectStatus("/api/v1/echo", {
    method: "POST",
    useCookie: false,
    bearer: rawKey,
    body: { message: "revoked-key-must-fail" }
  }, 401);
  assert(revokedEcho.json.error?.code === "UNAUTHORIZED", "Revoked key did not return the expected unauthorized error");
  record("Echo API with revoked key", "HTTP 401");

  const afterRevoke = await expectStatus("/api/keys", {}, 200);
  const revokedKey = afterRevoke.json.keys?.find((item) => item.id === keyId);
  assert(revokedKey?.revokedAt, "Revoked API key was not persisted as revoked");
  record("Revocation persisted");

  const usage = await expectStatus("/api/usage", {}, 200);
  const breakdown = usage.json.last30Days?.statusBreakdown;
  assert(breakdown && breakdown.successful >= 2 && breakdown.clientErrors >= 2 && breakdown.rateLimited >= 1 && (!providerFailureRecorded || breakdown.serverErrors >= 1), "Usage metering did not include successful and rejected authenticated requests");
  const meteredRequests = breakdown.successful + breakdown.clientErrors + breakdown.rateLimited + breakdown.serverErrors;
  assert(meteredRequests === usage.json.last30Days.requests, "Usage status categories must be mutually exclusive and reconcile with total metered requests");
  record("usage metering", JSON.stringify(breakdown));

  const audit = await expectStatus("/api/audit?limit=20", {}, 200);
  assert(Array.isArray(audit.json.events) && audit.json.events.some((event) => event.action === "api_key.created") && audit.json.events.some((event) => event.action === "api_key.revoked"), "Audit API did not expose key lifecycle events");
  record("developer audit feed");

  await expectStatus("/api/auth/logout", { method: "POST" }, 200);
  cookie = "";
  await expectStatus("/api/auth/me", {}, 401);
  record("logout and session invalidation");
  testsPassed = true;
} finally {
  const escapedEmail = email.replaceAll("'", "''");
  const cleanupSql = [
    `DELETE FROM "AuditEvent" WHERE actorId IN (SELECT id FROM "User" WHERE email = '${escapedEmail}') OR (targetType = 'api_key' AND targetId IN (SELECT id FROM "ApiKey" WHERE userId IN (SELECT id FROM "User" WHERE email = '${escapedEmail}')));`,
    `DELETE FROM "ApiUsage" WHERE userId IN (SELECT id FROM "User" WHERE email = '${escapedEmail}');`,
    `DELETE FROM "ApiKey" WHERE userId IN (SELECT id FROM "User" WHERE email = '${escapedEmail}');`,
    `DELETE FROM "User" WHERE email = '${escapedEmail}';`
  ].join(" ");
  const cleanup = spawnSync("npx", [
    "wrangler", "d1", "execute", "opeclax-pr1-c67178a-preview",
    "--remote", "--config", "wrangler.pr1-preview.jsonc", "--command", cleanupSql
  ], { encoding: "utf8", env: process.env });
  if (cleanup.stdout) console.log(cleanup.stdout.trim());
  if (cleanup.status !== 0) {
    if (cleanup.stderr) console.error(cleanup.stderr.trim());
    console.error("E2E cleanup: FAILED — manual read-only verification and targeted cleanup required");
    process.exitCode = 1;
  } else {
    console.log("E2E cleanup: Wrangler D1 cleanup command completed");
  }
  if (!testsPassed) console.error("Preview E2E: FAILED");
}

if (testsPassed && process.exitCode !== 1) {
  record("overall", "PASS");
}
