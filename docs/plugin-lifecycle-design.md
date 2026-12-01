# OPECLAX.AI Plugin Lifecycle — Design Proposal

**Status:** Proposal only — no database migration, installation endpoint, permission grant, or plugin execution is enabled by this document.

## 1. Security boundary

The current registry remains a read-only catalogue. A manifest describes a plugin; it does not authorize installation and does not grant executable code access to the platform.

Installing a plugin must never evaluate repository JavaScript, run an npm package, load an arbitrary remote URL, or execute a plugin inside the Next.js/Worker request process. The first lifecycle release should manage installation metadata and explicit capability grants only. Runtime execution requires a separate sandbox design, threat model, resource limits, and approval.

## 2. Lifecycle state machine

| State | Meaning | Allowed transitions |
|---|---|---|
| `AVAILABLE` | Valid, published manifest is discoverable | `REVIEW_REQUIRED` |
| `REVIEW_REQUIRED` | User must review publisher, pinned version, requested scopes and data access | `INSTALLED`, `REJECTED` |
| `INSTALLED` | Installation record is active at one immutable version | `UPDATE_AVAILABLE`, `DISABLED`, `UNINSTALLED` |
| `UPDATE_AVAILABLE` | A newer version exists; current version remains pinned | `REVIEW_REQUIRED` |
| `DISABLED` | Installation is retained but all grants are inactive | `INSTALLED`, `UNINSTALLED` |
| `REJECTED` | User declined the requested installation | `REVIEW_REQUIRED` |
| `UNINSTALLED` | Tombstone retained for audit; credentials/grants revoked | terminal |

No update should silently change the installed version or broaden permissions. An update returns to review and requires a new explicit consent step.

## 3. Manifest and supply-chain validation

Before installation, validate:
- Stable plugin ID and strict semantic version.
- Manifest schema version and supported platform API range.
- Publisher identity and verified repository URL.
- Immutable source commit and release/artifact digest (SHA-256).
- Requested capabilities against a server-owned allowlist.
- No path traversal, unsafe URL schemes, duplicate capabilities, unknown fields or mutable branch/tag references.
- Deprecation/revocation status and minimum supported platform version.

The registry must resolve a version to immutable provenance. A branch name such as `main` or a floating tag is not an integrity pin. A digest proves byte identity, not that code is safe.

## 4. Installation authorization

1. Require an authenticated developer session and CSRF/same-origin validation.
2. Load the manifest and provenance from the server-side registry; never trust a client-submitted manifest.
3. Revalidate schema, publisher, digest, policy and version immediately before writing.
4. Display the exact publisher, version, digest, requested capabilities, data access, network destinations and retention behavior.
5. Require a deliberate user confirmation for this exact version and exact capability set.
6. Store the installation with permissions initially inactive until the confirmation is committed.
7. Return only installation metadata. Never return secrets or grant a platform-wide execution token.

A plugin must not inherit the developer's full API key. Each capability grant is scoped to one installation and one owner. Use a narrow server-side token or broker only if a later execution design is approved.

## 5. Permission model

Start with a deny-by-default capability registry, for example:
- `echo:write`
- `ai:execute`
- `usage:read`
- `audit:read`

The server owns the capability definitions and maps each capability to specific API operations and data classes. A plugin manifest may request capabilities but cannot define new ones. Enforce authorization on every operation, not only during installation. Revoking one grant must take effect immediately.

Do not expose `admin:*`, raw session cookies, raw developer API keys, password hashes, provider credentials, arbitrary D1 access, arbitrary filesystem access, or arbitrary outbound networking to plugins.

## 6. Versioning and updates

- Pin every installation to `pluginId + semver + sourceCommit + artifactDigest`.
- Keep old versions immutable and addressable for audit and rollback.
- Treat an update as a new consent event; show permission additions/removals as a diff.
- Block installs and updates for revoked publishers, revoked releases, invalid signatures (when signing is introduced), unsupported API versions or known compromised digests.
- Rollback selects a previously approved immutable version; it must not restore revoked credentials or grants.

## 7. Uninstall and revocation

Uninstall is idempotent and must:
1. Mark the installation `UNINSTALLED`.
2. Revoke all installation-scoped grants/tokens.
3. Stop future scheduled or event-triggered work if such runtime exists.
4. Remove installation-owned configuration and references according to retention policy.
5. Preserve a minimal tombstone and audit record; do not retain secrets or plugin payloads unnecessarily.

Disable is reversible and retains configuration; uninstall is terminal. Both must deny new operations immediately.

## 8. Proposed persistence model (not implemented)

A future reviewed migration may introduce:
- `PluginInstallation`: owner ID, plugin ID, pinned version, source commit, artifact digest, lifecycle state, manifest snapshot hash, timestamps and uninstall timestamp.
- `PluginPermissionGrant`: installation ID, capability, active/revoked state, consent version and timestamps; unique per installation/capability.
- Reuse `AuditEvent` for append-only lifecycle events, with action names such as `plugin.install.reviewed`, `plugin.install.created`, `plugin.permission.granted`, `plugin.permission.revoked`, `plugin.update.approved`, `plugin.disabled`, and `plugin.uninstalled`.

Use foreign keys with owner isolation, unique constraints for one active installation per owner/plugin, indexes for owner/state and installation/capability, and explicit retention rules. Audit metadata must exclude credentials, raw tokens and request payloads. Exact DDL and D1 compatibility require a separate migration review.

## 9. API contract and implementation status

**Implemented read-only:**
- `GET /api/plugins`: list available, validated manifests.
- `GET /api/plugins/{id}`: retrieve one validated manifest.
- `GET /api/plugins/{id}/versions/{version}`: resolve only verified immutable release records. The release catalogue intentionally remains empty until a source commit and SHA-256 digest for the exact distributable artifact are independently verified; an unverified version returns `404` rather than fabricated provenance. Contract tests cover the empty-catalogue and invalid-provenance cases.

**Still proposed (not implemented):**
- `POST /api/plugin-installations/reviews`: create a short-lived review/consent challenge.
- `POST /api/plugin-installations`: confirm installation against the challenge and exact version/digest/capability set.
- `GET /api/plugin-installations`: list the current developer's installations.
- `POST /api/plugin-installations/{id}/disable`: disable and revoke grants.
- `POST /api/plugin-installations/{id}/enable`: re-enable only previously consented grants.
- `POST /api/plugin-installations/{id}/uninstall`: revoke grants and tombstone the installation.
- `POST /api/plugin-installations/{id}/updates/review`: compare and review a candidate version before approval.

All write routes require authenticated ownership checks, CSRF/same-origin checks, rate limits, idempotency, structured errors and audit events. No route should accept arbitrary code or a client-defined capability.

## 10. Required tests before enabling writes

- Invalid/unknown/revoked manifest, publisher, version, commit and digest are rejected.
- Path traversal, URL scheme abuse, oversized manifests and unknown capabilities are rejected.
- Cross-user installation read/write attempts return 404/403 without leaking existence.
- Consent challenge is single-use, short-lived, owner-bound and bound to exact digest and scopes.
- Concurrent install requests do not create duplicate active installations.
- Update permission expansion requires renewed consent.
- Disable/uninstall revokes every grant immediately and repeated uninstall is safe.
- Audit events are emitted once per committed transition and contain no secrets.
- D1 integration tests verify uniqueness and race behavior without assuming PostgreSQL transaction semantics.
- No plugin code executes as part of install, update, list, or uninstall.

## 11. Rollout gates

1. Review this design and threat model.
2. Approve exact schema/migration and rollback plan separately.
3. Implement read-only version/provenance metadata and contract tests.
4. Implement installation records and consent flow behind a disabled feature flag.
5. Verify against an isolated disposable D1 database.
6. Enable Preview-only install management after security review.
7. Consider sandboxed execution only as a separate project and approval.

**Current behavior remains read-only.** This proposal does not alter the D1 schema, run migrations, add write endpoints, or execute plugin code.
