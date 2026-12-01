import { createHmac, randomBytes } from "node:crypto";
import { hashApiKey } from "@/lib/keys";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { clientIpFromHeaders, isAllowedOrigin } from "@/lib/origin";

const COOKIE_NAME = "okk_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function authKey() {
  const value = process.env.AUTH_SECRET;
  if (!value || Buffer.byteLength(value) < 32) throw new Error("AUTH_SECRET must contain at least 32 bytes");
  return new TextEncoder().encode(value);
}

export async function createSession(user: { id: string; email: string; role: string }) {
  const token = await new SignJWT({ email: user.email })
    .setProtectedHeader({ alg: "HS256" }).setSubject(user.id).setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`).sign(authKey());
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: SESSION_SECONDS
  });
}

export async function getSession() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, authKey());
    if (!payload.sub) return null;
    const user = await getDb().user.findUnique({ where: { id: payload.sub }, select: { id: true, email: true, role: true } });
    if (!user) return null;
    return { id: user.id, email: user.email, role: user.role };
  } catch { return null; }
}

export async function requireUser() {
  const session = await getSession();
  if (!session) return null;
  return getDb().user.findUnique({ where: { id: session.id }, select: { id: true, email: true, name: true, role: true } });
}

export async function sameOrigin(request: Request) {
  return isAllowedOrigin(request.url, request.headers.get("origin"), process.env.APP_ORIGIN);
}

export function apiError(message: string, status: number) {
  return NextResponse.json({ error: { message } }, { status });
}

export async function getApiKey(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  const match = /^Bearer (okk_live_[A-Za-z0-9_-]{32,})$/.exec(auth);
  if (!match) return null;
  const key = await getDb().apiKey.findUnique({ where: { keyHash: hashApiKey(match[1]) } });
  if (!key || key.revokedAt || (key.expiresAt && key.expiresAt <= new Date())) return null;
  return key;
}

export async function rateLimit(bucketKey: string, limit: number) {
  const windowStart = new Date(Math.floor(Date.now() / 60_000) * 60_000);
  const bucket = await getDb().rateLimitBucket.upsert({
    where: { bucketKey_windowStart: { bucketKey, windowStart } },
    create: { bucketKey, windowStart, count: 1 },
    update: { count: { increment: 1 } }
  });
  return { allowed: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count), resetAt: new Date(windowStart.getTime() + 60_000) };
}

export async function rateLimitRequest(request: Request, scope: string, limit: number) {
  const ip = clientIpFromHeaders(request.headers);
  const fingerprint = createHmac("sha256", authKey()).update(ip).digest("hex").slice(0, 32);
  return rateLimit(`${scope}:${fingerprint}`, limit);
}


export async function recordApiUsage(input: {
  userId: string;
  apiKeyId?: string;
  requestId: string;
  method: string;
  path: string;
  statusCode: number;
  latencyMs: number;
}) {
  try {
    await getDb().apiUsage.create({
      data: {
        userId: input.userId,
        ...(input.apiKeyId ? { apiKeyId: input.apiKeyId } : {}),
        requestId: input.requestId,
        method: input.method,
        path: input.path,
        statusCode: input.statusCode,
        latencyMs: Math.max(0, Math.round(input.latencyMs))
      }
    });
    return true;
  } catch {
    return false;
  }
}

export async function audit(actorId: string | null, action: string, targetType: string, targetId?: string, metadata: Record<string, unknown> = {}) {
  await getDb().auditEvent.create({
    data: { actorId, action, targetType, targetId, metadata: JSON.parse(JSON.stringify(metadata)) }
  });
}

export async function requestId() {
  return `req_${randomBytes(12).toString("hex")}`;
}

export async function clearSession() {
  (await cookies()).delete(COOKIE_NAME);
}
