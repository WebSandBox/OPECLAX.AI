import { NextResponse } from "next/server";
import { audit, clearSession, getSession, sameOrigin } from "@/lib/security";

export async function POST(request: Request) {
  if (!await sameOrigin(request)) return NextResponse.json({ error: { message: "Cross-origin request rejected" } }, { status: 403 });
  const session = await getSession();
  if (session) await audit(session.id, "account.signed_out", "user", session.id);
  await clearSession();
  return NextResponse.json({ ok: true });
}
