import { setTimeout as delay } from "node:timers/promises";

const origin = process.env.PREVIEW_ORIGIN;
if (!origin) {
  throw new Error("PREVIEW_ORIGIN is required for the isolated Preview smoke test.");
}

const accessClientId = process.env.CF_ACCESS_CLIENT_ID;
const accessClientSecret = process.env.CF_ACCESS_CLIENT_SECRET;
if (!accessClientId || !accessClientSecret) {
  throw new Error(
    "CF_ACCESS_CLIENT_ID and CF_ACCESS_CLIENT_SECRET are required; refusing to run an unauthenticated Preview smoke test.",
  );
}

const expected = [
  "zskbot/docs-developer-tools",
  "zskbot/OPECLAX-PAGES-PREVIEW",
  "OCodejs/OCODEJS",
  "OCodejs/ocodejs.github.io",
  "zskbot/gh-aw",
  "zskbot/roadmap",
  "OCodejs/cli-hub",
  "OCodejs/eve-chat-template",
  "Velclaw/jev-and-ai-sdk",
  "OCodejs/codespaces",
  "OCodejs/studio",
  "Velclaw/ocode.js",
];
const knownPrivate = new Set(["OCodejs/eve-chat-template"]);

async function getJson(path) {
  let lastError = null;
  for (let attempt = 1; attempt <= 10; attempt += 1) {
    try {
      const response = await fetch(new URL(path, origin), {
        headers: {
          accept: "application/json",
          "cache-control": "no-cache",
          "CF-Access-Client-Id": accessClientId,
          "CF-Access-Client-Secret": accessClientSecret,
        },
        signal: AbortSignal.timeout(20_000),
      });
      const raw = await response.text();
      let body = null;
      try {
        body = raw ? JSON.parse(raw) : null;
      } catch {
        body = null;
      }
      if (response.ok) {
        return {
          status: response.status,
          body,
          contentType: response.headers.get("content-type") ?? "unknown",
          raw: raw.slice(0, 500),
        };
      }
      lastError = new Error(
        `${path} returned HTTP ${response.status}: ${raw.slice(0, 300)}`,
      );
    } catch (error) {
      lastError = error;
    }
    if (attempt < 10) await delay(3_000);
  }
  throw lastError ?? new Error(`Unable to reach ${path}`);
}

const health = await getJson("/api/health");
if (health.body?.status !== "operational") {
  throw new Error(`Preview health is not operational: ${JSON.stringify({
    status: health.status,
    contentType: health.contentType,
    body: health.body,
    raw: health.raw,
  })}`);
}

const registry = await getJson("/api/ecosystem/repositories");
const rows = registry.body?.repositories;
if (!Array.isArray(rows)) {
  throw new Error(`Registry response is not valid JSON with a repositories array: ${JSON.stringify({
    status: registry.status,
    contentType: registry.contentType,
    body: registry.body,
    raw: registry.raw,
  })}`);
}

const byName = new Map(rows.map((row) => [`${row.owner}/${row.name}`, row]));
const absent = expected.filter((name) => !byName.has(name));
const unexpected = rows
  .map((row) => `${row.owner}/${row.name}`)
  .filter((name) => !expected.includes(name));
const readable = [];
const blockedPrivate = [];
const failures = [];

for (const name of expected) {
  const row = byName.get(name);
  if (!row) continue;
  if (!row.error) {
    readable.push(name);
  } else if (knownPrivate.has(name) && row.error === "not_found") {
    blockedPrivate.push(name);
  } else {
    failures.push({ repository: name, category: row.error });
  }
}

if (rows.length !== expected.length || absent.length || unexpected.length || failures.length) {
  throw new Error(JSON.stringify({
    message: "Preview registry smoke test failed.",
    expected: expected.length,
    observed: rows.length,
    absent,
    unexpected,
    failures,
  }));
}

const evidence = {
  health: { status: health.status, serviceStatus: health.body.status },
  registry: {
    status: registry.status,
    authentication: registry.body.authentication ?? "unknown",
    expected: expected.length,
    readable: readable.length,
    blockedPrivate,
  },
};

if (blockedPrivate.length) {
  console.warn("PREVIEW_SMOKE_TEST=PASS_WITH_KNOWN_PRIVATE_ACCESS_BLOCKER");
} else {
  console.log("PREVIEW_SMOKE_TEST=PASS");
}
console.log("PREVIEW_SMOKE_EVIDENCE=" + JSON.stringify(evidence));
