/**
 * Pure policy layer for the OPECLAX.AI plugin lifecycle.
 *
 * This module deliberately has no database, network, filesystem, or code-execution
 * dependency. It is safe to use in API handlers and unit tests, but does not itself
 * persist installations or grant capabilities.
 */

export const PLUGIN_CAPABILITIES = [
  "echo:write",
  "ai:execute",
  "usage:read",
  "audit:read"
] as const;

export type PluginCapability = (typeof PLUGIN_CAPABILITIES)[number];

export const PLUGIN_INSTALLATION_STATES = [
  "AVAILABLE",
  "REVIEW_REQUIRED",
  "INSTALLED",
  "UPDATE_AVAILABLE",
  "DISABLED",
  "REJECTED",
  "UNINSTALLED"
] as const;

export type PluginInstallationState = (typeof PLUGIN_INSTALLATION_STATES)[number];

export interface ImmutablePluginRelease {
  pluginId: string;
  version: string;
  publisher: string;
  sourceCommit: string;
  artifactDigest: string;
  requestedCapabilities: readonly string[];
}

export interface PluginConsent {
  pluginId: string;
  version: string;
  sourceCommit: string;
  artifactDigest: string;
  capabilities: readonly string[];
}

const TRANSITIONS: Record<PluginInstallationState, readonly PluginInstallationState[]> = {
  AVAILABLE: ["REVIEW_REQUIRED"],
  REVIEW_REQUIRED: ["INSTALLED", "REJECTED"],
  INSTALLED: ["UPDATE_AVAILABLE", "DISABLED", "UNINSTALLED"],
  UPDATE_AVAILABLE: ["REVIEW_REQUIRED"],
  DISABLED: ["INSTALLED", "UNINSTALLED"],
  REJECTED: ["REVIEW_REQUIRED"],
  UNINSTALLED: []
};

const PLUGIN_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SEMVER = /^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-([0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*))?(?:\\+([0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*))?$/;
const COMMIT_SHA = /^[a-f0-9]{40}$/i;
const SHA256 = /^[a-f0-9]{64}$/i;

export class PluginLifecyclePolicyError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "PluginLifecyclePolicyError";
    this.code = code;
  }
}

export function validateImmutablePluginRelease(
  release: ImmutablePluginRelease
): ImmutablePluginRelease {
  if (!PLUGIN_ID.test(release.pluginId)) {
    throw new PluginLifecyclePolicyError("INVALID_PLUGIN_ID", "Plugin ID is invalid.");
  }
  if (!release.publisher.trim() || release.publisher.length > 120) {
    throw new PluginLifecyclePolicyError("INVALID_PUBLISHER", "Publisher identity is required.");
  }
  if (!SEMVER.test(release.version)) {
    throw new PluginLifecyclePolicyError("INVALID_VERSION", "A strict semantic version is required.");
  }
  if (!COMMIT_SHA.test(release.sourceCommit)) {
    throw new PluginLifecyclePolicyError("MUTABLE_SOURCE", "Release source must be pinned to a full commit SHA.");
  }
  if (!SHA256.test(release.artifactDigest)) {
    throw new PluginLifecyclePolicyError("INVALID_DIGEST", "A SHA-256 artifact digest is required.");
  }
  if (new Set(release.requestedCapabilities).size !== release.requestedCapabilities.length) {
    throw new PluginLifecyclePolicyError("DUPLICATE_CAPABILITY", "Duplicate capabilities are not allowed.");
  }
  for (const capability of release.requestedCapabilities) {
    if (!PLUGIN_CAPABILITIES.includes(capability as PluginCapability)) {
      throw new PluginLifecyclePolicyError("UNKNOWN_CAPABILITY", `Unsupported capability: ${capability}`);
    }
  }
  return {
    ...release,
    requestedCapabilities: [...release.requestedCapabilities].sort()
  };
}

export function canTransitionPluginState(
  from: PluginInstallationState,
  to: PluginInstallationState
): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertPluginStateTransition(
  from: PluginInstallationState,
  to: PluginInstallationState
): void {
  if (!canTransitionPluginState(from, to)) {
    throw new PluginLifecyclePolicyError(
      "INVALID_STATE_TRANSITION",
      `Plugin installation cannot transition from ${from} to ${to}.`
    );
  }
}

export function getPluginCapabilityDiff(
  current: readonly string[],
  candidate: readonly string[]
): { added: PluginCapability[]; removed: PluginCapability[] } {
  const currentSet = new Set(current);
  const candidateSet = new Set(candidate);
  const isKnown = (value: string): value is PluginCapability =>
    PLUGIN_CAPABILITIES.includes(value as PluginCapability);

  return {
    added: [...candidateSet].filter((value): value is PluginCapability =>
      !currentSet.has(value) && isKnown(value)
    ).sort(),
    removed: [...currentSet].filter((value): value is PluginCapability =>
      !candidateSet.has(value) && isKnown(value)
    ).sort()
  };
}

/**
 * Verifies the exact immutable release and capability set the user reviewed.
 * Call this immediately before persisting an installation or update approval.
 */
export function assertPluginConsentMatches(
  releaseInput: ImmutablePluginRelease,
  consent: PluginConsent
): void {
  const release = validateImmutablePluginRelease(releaseInput);
  const consentCapabilities = [...consent.capabilities].sort();

  if (
    consent.pluginId !== release.pluginId ||
    consent.version !== release.version ||
    consent.sourceCommit.toLowerCase() !== release.sourceCommit.toLowerCase() ||
    consent.artifactDigest.toLowerCase() !== release.artifactDigest.toLowerCase() ||
    JSON.stringify(consentCapabilities) !== JSON.stringify(release.requestedCapabilities)
  ) {
    throw new PluginLifecyclePolicyError(
      "CONSENT_MISMATCH",
      "Consent does not match the exact release and capability set being installed."
    );
  }
}
