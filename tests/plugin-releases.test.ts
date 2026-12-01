import test from "node:test";
import assert from "node:assert/strict";
import {
  getPluginRelease,
  listPluginReleases,
  PluginReleaseSchema
} from "../lib/plugins/releases";

test("release catalogue does not invent provenance for unpinned registry entries", () => {
  assert.deepEqual(listPluginReleases("echo-webhook-starter"), []);
  assert.equal(getPluginRelease("echo-webhook-starter", "0.1.0"), null);
});

test("release schema requires immutable commit and SHA-256 artifact digest", () => {
  const valid = {
    pluginId: "echo-webhook-starter",
    version: "1.0.0",
    publisher: "OPECLAX.AI",
    sourceCommit: "a".repeat(40),
    artifactDigest: "b".repeat(64),
    requiredCapabilities: ["echo:write"]
  };
  assert.equal(PluginReleaseSchema.safeParse(valid).success, true);
  assert.equal(PluginReleaseSchema.safeParse({ ...valid, sourceCommit: "main" }).success, false);
  assert.equal(PluginReleaseSchema.safeParse({ ...valid, artifactDigest: "unknown" }).success, false);
  assert.equal(PluginReleaseSchema.safeParse({ ...valid, requiredCapabilities: ["admin:*"] }).success, false);
  assert.equal(PluginReleaseSchema.safeParse({ ...valid, requiredCapabilities: ["echo:write", "echo:write"] }).success, false);
});
