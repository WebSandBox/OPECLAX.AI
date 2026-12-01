import { NextResponse } from "next/server";
import { getPlugin } from "@/lib/plugins/registry";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const plugin = getPlugin(id);
  if (!plugin) return NextResponse.json({ error: { message: "Plugin not found" } }, { status: 404 });
  return NextResponse.json({ plugin }, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=300" }
  });
}
