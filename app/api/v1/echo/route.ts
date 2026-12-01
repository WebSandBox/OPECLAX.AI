import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getApiKey, rateLimit, recordApiUsage, requestId } from "@/lib/security";

export const runtime = "nodejs";
const schema = z.object({ message: z.string().min(1).max(2000), sentAt: z.string().datetime().optional() });

export async function POST(request: Request) {
  const id = await requestId();
  const started = Date.now();
  const key = await getApiKey(request);
  if (!key) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "A valid OPECLAX.AI API key is required", requestId: id } }, { status: 401 });

  const record = (statusCode: number) => recordApiUsage({
    userId: key.userId, apiKeyId: key.id, requestId: id,
    method: "POST", path: "/api/v1/echo", statusCode, latencyMs: Date.now() - started
  });

  const scopes = Array.isArray(key.scopes) ? key.scopes : [];
  if (!scopes.includes("echo:write")) {
    await record(403);
    return NextResponse.json({ error: { code: "INSUFFICIENT_SCOPE", message: "The API key does not include echo:write", requestId: id } }, { status: 403 });
  }

  let limit: Awaited<ReturnType<typeof rateLimit>>;
  try {
    limit = await rateLimit(`key:${key.id}`, key.rateLimitPerMinute);
  } catch {
    await record(503);
    return NextResponse.json({ error: { code: "RATE_LIMITER_UNAVAILABLE", message: "Rate limiting is temporarily unavailable", requestId: id } }, { status: 503, headers: { "X-Request-Id": id } });
  }
  if (!limit.allowed) {
    await record(429);
    return NextResponse.json({ error: { code: "RATE_LIMITED", message: "Per-minute API limit exceeded", requestId: id, resetAt: limit.resetAt } }, { status: 429, headers: { "Retry-After": "60", "X-RateLimit-Remaining": "0", "X-Request-Id": id } });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    await record(400);
    return NextResponse.json({ error: { code: "INVALID_ARGUMENT", message: "message must be between 1 and 2000 characters", requestId: id } }, { status: 400 });
  }

  await record(200);
  try { await getDb().apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } }); } catch { /* Usage recording must not fail the Echo response. */ }
  return NextResponse.json({ data: { echo: parsed.data.message, receivedAt: new Date().toISOString() }, meta: { requestId: id, rateLimit: { limit: key.rateLimitPerMinute, remaining: limit.remaining, resetAt: limit.resetAt } } }, { headers: { "X-Request-Id": id, "X-RateLimit-Limit": String(key.rateLimitPerMinute), "X-RateLimit-Remaining": String(limit.remaining) } });
}
