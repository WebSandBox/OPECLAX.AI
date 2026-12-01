import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { apiError, audit, getApiKey, getSession, rateLimit, rateLimitRequest, recordApiUsage, requestId, sameOrigin } from "@/lib/security";
import { executeUnifiedAI, gatewayStatus } from "@/lib/ai/remote";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  provider: z.enum(["auto", "fusion", "openai", "claude", "codex"]).default("auto"),
  task: z.enum(["chat", "code", "reasoning", "writing"]).default("chat"),
  prompt: z.string().trim().min(3).max(6000),
  system: z.string().trim().max(1200).optional()
});

export async function GET() {
  return NextResponse.json(gatewayStatus());
}

export async function POST(request: Request) {
  const session = await getSession();
  const apiKey = session ? null : await getApiKey(request);
  if (!session && !apiKey) return apiError("Sign in or provide an API key with ai:execute scope.", 401);

  const started = Date.now();
  const id = await requestId();
  const record = (statusCode: number) => recordApiUsage({
    userId: session?.id ?? apiKey!.userId,
    ...(apiKey ? { apiKeyId: apiKey.id } : {}),
    requestId: id, method: "POST", path: "/api/ai/gateway",
    statusCode, latencyMs: Date.now() - started
  });

  // Browser session requests require same-origin protection (CSRF).
  // Bearer API-key requests are server-to-server and must not depend on an Origin header.
  if (session && !await sameOrigin(request)) {
    await record(403);
    return apiError("Cross-origin request rejected.", 403);
  }
  if (apiKey) {
    const scopes = Array.isArray(apiKey.scopes) ? apiKey.scopes : [];
    if (!scopes.includes("ai:execute")) {
      await record(403);
      return apiError("The API key does not include ai:execute.", 403);
    }
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    await record(400);
    return apiError("Enter a prompt between 3 and 6,000 characters.", 400);
  }

  try {
    const limit = apiKey
      ? await rateLimit("ai-key:" + apiKey.id, Math.min(apiKey.rateLimitPerMinute, 5))
      : await rateLimitRequest(request, "opclax-ai-gateway", 5);
    if (!limit.allowed) { await record(429); return apiError("AI request limit reached. Try again in one minute.", 429); }
  } catch {
    await record(503);
    return apiError("AI rate limiting is unavailable. Check the isolated Preview D1 binding.", 503);
  }

  try {
    const result = await executeUnifiedAI(parsed.data);
    let telemetryStatus: "recorded" | "degraded" = "recorded";
    try {
      if (!await record(200)) telemetryStatus = "degraded";
      if (apiKey) {
        try {
          await getDb().apiKey.update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } });
        } catch {
          telemetryStatus = "degraded";
        }
      }
      await audit(session?.id ?? apiKey?.userId ?? null, "ai.gateway.executed", "ai_request", id, {
        provider: result.provider,
        task: parsed.data.task,
        credentialType: apiKey ? "api_key" : "session"
      });
    } catch {
      // Do not leak database details or discard a successful provider result because telemetry is degraded.
      telemetryStatus = "degraded";
    }
    return NextResponse.json({ ...result, routedBy: "OPECLAX.AI", requestId: id, telemetryStatus }, {
      headers: { "X-Request-Id": id }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The AI request failed.";
    const status = message.includes("disabled") || message.includes("not configured") || message.includes("No remote provider") ? 503
      : message.includes("(429)") ? 429 : message.includes("(408)") || message.includes("timed out") ? 504 : 502;
    await record(status);
    return NextResponse.json({ error: { message, requestId: id } }, {
      status,
      headers: { "X-Request-Id": id }
    });
  }
}
