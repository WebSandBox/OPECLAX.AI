import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/security";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: { message: "Authentication required" } }, { status: 401 });
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const where = { userId: session.id, occurredAt: { gte: since } };
  const now = new Date();
  const [totalRequests, requests30d, successful30d, latency, activeKeys, successfulResponses, clientErrors, rateLimited, serverErrors] = await Promise.all([
    getDb().apiUsage.count({ where: { userId: session.id } }),
    getDb().apiUsage.count({ where }),
    getDb().apiUsage.count({ where: { ...where, statusCode: { lt: 400 } } }),
    getDb().apiUsage.aggregate({ where, _avg: { latencyMs: true } }),
    getDb().apiKey.count({ where: { userId: session.id, revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] } }),
    getDb().apiUsage.count({ where: { ...where, statusCode: { gte: 200, lt: 300 } } }),
    getDb().apiUsage.count({ where: { ...where, statusCode: { gte: 400, lt: 500, not: 429 } } }),
    getDb().apiUsage.count({ where: { ...where, statusCode: 429 } }),
    getDb().apiUsage.count({ where: { ...where, statusCode: { gte: 500, lt: 600 } } })
  ]);
  return NextResponse.json({
    totalRequests,
    activeKeys,
    last30Days: {
      requests: requests30d,
      successRate: requests30d ? Math.round(successful30d / requests30d * 100) : 100,
      averageLatencyMs: Math.round(latency._avg.latencyMs ?? 0),
      statusBreakdown: {
        successful: successfulResponses,
        clientErrors,
        rateLimited,
        serverErrors
      }
    }
  });
}
