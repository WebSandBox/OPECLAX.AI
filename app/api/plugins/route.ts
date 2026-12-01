import { NextResponse } from "next/server";
import { listPlugins } from "@/lib/plugins/registry";

export function GET() {
  return NextResponse.json({
    registryVersion: "2026-12",
    readOnly: true,
    total: listPlugins().length,
    plugins: listPlugins()
  }, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=300" }
  });
}
