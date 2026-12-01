import { NextResponse } from "next/server";
import { getPlugin } from "@/lib/plugins/registry";
import { getPluginRelease } from "@/lib/plugins/releases";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; version: string }> }
) {
  const { id, version } = await context.params;

  if (!getPlugin(id)) {
    return NextResponse.json(
      { error: { code: "PLUGIN_NOT_FOUND", message: "Plugin not found" } },
      { status: 404 }
    );
  }

  const release = getPluginRelease(id, version);
  if (!release) {
    return NextResponse.json(
      { error: { code: "PLUGIN_RELEASE_NOT_FOUND", message: "Verified plugin release not found" } },
      { status: 404 }
    );
  }

  return NextResponse.json({ release }, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=300" }
  });
}
