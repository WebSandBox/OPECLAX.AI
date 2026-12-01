import { z } from "zod";
import { PLUGIN_CAPABILITIES } from "@/lib/plugins/lifecycle";

const capabilitySchema = z.enum(PLUGIN_CAPABILITIES);
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

export const PluginReleaseSchema = z.object({
  pluginId: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  version: z.string().regex(semver),
  publisher: z.string().trim().min(1).max(120),
  sourceCommit: z.string().regex(/^[a-f0-9]{40}$/i),
  artifactDigest: z.string().regex(/^[a-f0-9]{64}$/i),
  requiredCapabilities: z.array(capabilitySchema)
    .refine((items) => new Set(items).size === items.length, "Capabilities must be unique")
}).strict();

export type PluginRelease = z.infer<typeof PluginReleaseSchema>;

/**
 * Read-only immutable release catalogue.
 *
 * Keep this empty until a release has independently verified source provenance
 * and a SHA-256 digest for the exact distributable artifact. Never infer a digest
 * from a tag, branch name, or manifest.
 */
const pluginReleases: PluginRelease[] = [];

export function listPluginReleases(pluginId: string): PluginRelease[] {
  return pluginReleases
    .filter((release) => release.pluginId === pluginId)
    .map((release) => PluginReleaseSchema.parse(release));
}

export function getPluginRelease(pluginId: string, version: string): PluginRelease | null {
  const release = pluginReleases.find(
    (item) => item.pluginId === pluginId && item.version === version
  );
  return release ? PluginReleaseSchema.parse(release) : null;
}
