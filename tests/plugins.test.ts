import test from "node:test";
import assert from "node:assert/strict";
import { getPlugin, listPlugins, PluginManifestSchema } from "../lib/plugins/registry";

test("plugin registry validates and lists the Echo reference integration", () => {
  const plugins = listPlugins();
  assert.equal(plugins.length, 1);
  assert.equal(plugins[0].id, "echo-webhook-starter");
  assert.deepEqual(plugins[0].requiredScopes, ["echo:write"]);
  assert.equal(getPlugin("echo-webhook-starter")?.status, "preview");
  assert.equal(getPlugin("missing-plugin"), null);
});

test("plugin manifests reject unsafe IDs and unsupported capabilities", () => {
  const base = {
    id: "safe-plugin",
    name: "Safe Plugin",
    version: "1.0.0",
    description: "A valid test manifest for the plugin registry.",
    kind: "example",
    status: "preview",
    requiredScopes: ["echo:write"],
    sourcePath: "examples/plugins/safe-plugin"
  };
  assert.equal(PluginManifestSchema.safeParse(base).success, true);
  assert.equal(PluginManifestSchema.safeParse({ ...base, id: "../unsafe" }).success, false);
  assert.equal(PluginManifestSchema.safeParse({ ...base, requiredScopes: ["admin:*"] }).success, false);
  assert.equal(PluginManifestSchema.safeParse({ ...base, sourcePath: "examples/plugins/../../secrets" }).success, false);
});
