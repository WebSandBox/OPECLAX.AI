import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { API_KEY_SCOPES, generateApiKey, hashApiKey, isValidApiKeyScopes } from "@/lib/keys";
import { apiError, audit, getSession, sameOrigin } from "@/lib/security";

export const runtime = "nodejs";
const schema = z.object({
  name: z.string().trim().min(1).max(80),
  scopes: z.array(z.enum(API_KEY_SCOPES)).min(1).max(API_KEY_SCOPES.length).default(["echo:write"])
    .refine((scopes) => new Set(scopes).size === scopes.length, "Scopes must be unique"),
  rateLimitPerMinute: z.number().int().min(1).max(60).default(60)
});

export async function GET() {
  const session = await getSession();
  if (!session) return apiError("Authentication required", 401);
  const keys = await getDb().apiKey.findMany({
    where: { userId: session.id },
    select: { id: true, name: true, prefix: true, scopes: true, rateLimitPerMinute: true, expiresAt: true, revokedAt: true, lastUsedAt: true, createdAt: true },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json({ keys });
}

export async function POST(request: Request) {
  if (!await sameOrigin(request)) return apiError("Cross-origin request rejected", 403);
  const session = await getSession();
  if (!session) return apiError("Authentication required", 401);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Provide a key name and one or more unique supported scopes.", 400);
  if (!isValidApiKeyScopes(parsed.data.scopes)) return apiError("Provide one or more unique supported scopes.", 400);
  const generated = generateApiKey();
  const key = await getDb().apiKey.create({
    data: {
      userId: session.id,
      name: parsed.data.name,
      prefix: generated.prefix,
      keyHash: hashApiKey(generated.raw),
      scopes: parsed.data.scopes,
      rateLimitPerMinute: parsed.data.rateLimitPerMinute
    }
  });
  await audit(session.id, "api_key.created", "api_key", key.id, { prefix: key.prefix, scopes: parsed.data.scopes });
  return NextResponse.json({
    apiKey: generated.raw,
    key: { id: key.id, name: key.name, prefix: key.prefix, scopes: parsed.data.scopes, rateLimitPerMinute: key.rateLimitPerMinute, expiresAt: null, createdAt: key.createdAt, revokedAt: null }
  }, { status: 201 });
}
