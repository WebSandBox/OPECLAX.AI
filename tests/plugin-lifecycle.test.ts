import test from "node:test";
import assert from "node:assert/strict";
import {
  assertPluginConsentMatches,
  assertPluginStateTransition,
  canTransitionPluginState,
  getPluginCapabilityDiff,
  PluginLifecyclePolicyError,
  validateImmutablePluginRelease
} from "../lib/plugins/lifecycle";

const release = {
  pluginId: "echo-webhook-starter",
  version: "1.2.3",
  publisher: "OPECLAX.AI",
  sourceCommit: "a".repeat(40),
  artifactDigest: "b".repeat(64),
  requestedCapabilities: ["echo:write", "usage:read"]
};

test("validates immutable release provenance and normalizes capabilities", () => {
  const result = validateImmutablePluginRelease(release);
  assert.deepEqual(result.requestedCapabilities, ["echo:write", "usage:read"]);
});

test("rejects mutable refs, malformed digests and unknown capabilities", () => {
  assert.throws(
    () => validateImmutablePluginRelease({ ...release, sourceCommit: "main" }),
    (error: unknown) => error instanceof PluginLifecyclePolicyError && error.code === "MUTABLE_SOURCE"
  );
  assert.throws(
    () => validateImmutablePluginRelease({ ...release, artifactDigest: "sha256:abc" }),
    (error: unknown) => error instanceof PluginLifecyclePolicyError && error.code === "INVALID_DIGEST"
  );
  assert.throws(
    () => validateImmutablePluginRelease({ ...release, requestedCapabilities: ["admin:*"] }),
    (error: unknown) => error instanceof PluginLifecyclePolicyError && error.code === "UNKNOWN_CAPABILITY"
  );
});

test("rejects duplicate capabilities and non-semver versions", () => {
  assert.throws(
    () => validateImmutablePluginRelease({ ...release, requestedCapabilities: ["echo:write", "echo:write"] }),
    (error: unknown) => error instanceof PluginLifecyclePolicyError && error.code === "DUPLICATE_CAPABILITY"
  );
  assert.throws(
    () => validateImmutablePluginRelease({ ...release, version: "latest" }),
    (error: unknown) => error instanceof PluginLifecyclePolicyError && error.code === "INVALID_VERSION"
  );
});

test("enforces lifecycle transitions and terminal uninstall", () => {
  assert.equal(canTransitionPluginState("REVIEW_REQUIRED", "INSTALLED"), true);
  assert.equal(canTransitionPluginState("INSTALLED", "DISABLED"), true);
  assert.equal(canTransitionPluginState("UNINSTALLED", "INSTALLED"), false);
  assert.throws(
    () => assertPluginStateTransition("UNINSTALLED", "INSTALLED"),
    (error: unknown) => error instanceof PluginLifecyclePolicyError && error.code === "INVALID_STATE_TRANSITION"
  );
});

test("computes least-privilege capability changes for update review", () => {
  assert.deepEqual(
    getPluginCapabilityDiff(["echo:write", "usage:read"], ["echo:write", "audit:read"]),
    { added: ["audit:read"], removed: ["usage:read"] }
  );
});

test("binds consent to the exact release and requested capabilities", () => {
  assertPluginConsentMatches(release, {
    pluginId: release.pluginId,
    version: release.version,
    sourceCommit: release.sourceCommit,
    artifactDigest: release.artifactDigest,
    capabilities: ["usage:read", "echo:write"]
  });
  assert.throws(
    () => assertPluginConsentMatches(release, {
      pluginId: release.pluginId,
      version: release.version,
      sourceCommit: release.sourceCommit,
      artifactDigest: release.artifactDigest,
      capabilities: ["echo:write"]
    }),
    (error: unknown) => error instanceof PluginLifecyclePolicyError && error.code === "CONSENT_MISMATCH"
  );
});
