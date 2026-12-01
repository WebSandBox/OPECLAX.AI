import { z } from "zod";

export const PluginManifestSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(2).max(80),
  version: z.string().min(5).max(40),
  description: z.string().min(10).max(500),
  kind: z.enum(["example", "integration"]),
  status: z.enum(["preview", "stable", "deprecated"]),
  requiredScopes: z.array(z.enum(["echo:write", "ai:execute"])).default([]),
  sourcePath: z.string().refine((path) => path.startsWith("examples/plugins/") && path.split("/").length === 3 && !path.includes("..")),
  homepage: z.string().url().optional()
});

export type PluginManifest = z.infer<typeof PluginManifestSchema>;

export const pluginRegistry: PluginManifest[] = [
  {
    id: "echo-webhook-starter",
    name: "Echo Webhook Starter",
    version: "0.1.0",
    description: "A reference integration that calls the authenticated Echo API using a server-side API key.",
    kind: "example",
    status: "preview",
    requiredScopes: ["echo:write"],
    sourcePath: "examples/plugins/echo-webhook-starter"
  }
];

export function listPlugins() {
  return pluginRegistry.map((plugin) => PluginManifestSchema.parse(plugin));
}

export function getPlugin(id: string) {
  const plugin = pluginRegistry.find((item) => item.id === id);
  return plugin ? PluginManifestSchema.parse(plugin) : null;
}
