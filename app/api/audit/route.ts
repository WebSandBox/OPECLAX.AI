import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/security";

export const runtime = "nodejs";
const querySchema = z.object({
  cursor: z.string().min(1).max(64).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50)
});

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: { message: "Authentication required" } }, { status: 401 });

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    cursor: url.searchParams.get("cursor") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined
  });
  if (!parsed.success) return NextResponse.json({ error: { message: "Invalid audit log pagination parameters" } }, { status: 400 });

  const { cursor, limit } = parsed.data;
  const events = await getDb().auditEvent.findMany({
    where: { actorId: session.id },
    select: { id: true, action: true, targetType: true, targetId: true, metadata: true, createdAt: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {})
  });
  const hasMore = events.length > limit;
  const items = hasMore ? events.slice(0, limit) : events;
  return NextResponse.json({
    events: items,
    page: { limit, hasMore, nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null }
  });
}
