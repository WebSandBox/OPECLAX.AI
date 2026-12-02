# OPECLAX.AI Release Checklist

Scope: repository release candidates verified on the exact commit and the isolated Cloudflare Preview Worker only.

## Required release gates

Every required item must be PASS before a release candidate is marked ready. Use BLOCKED when infrastructure, credentials, runner allocation or permissions prevent a check; use NOT RUN when it was not attempted.

- [ ] Repository diff and branch scope reviewed; no unapproved main/Production changes.
- [ ] Dependency integrity and high-severity dependency audit reviewed.
- [ ] Prisma schema validation.
- [ ] ESLint and TypeScript.
- [ ] Unit and security regression tests.
- [ ] Next.js production build and OpenNext Worker build.
- [ ] OpenAPI and documentation-link checks.
- [ ] GitHub Actions required workflows complete on the exact commit.
- [ ] Isolated Cloudflare Preview build/deployment verified against the repository's Preview config.
- [ ] HTTP smoke checks for `/`, `/dashboard`, `/docs`, `/api/health`, `/api/ai/gateway`, and expected unauthenticated auth/key responses.
- [ ] Disposable Preview E2E for registration/login/session, API-key create/list/revoke, scoped API success, revoked-key rejection and cleanup.
- [ ] Registry verification records authentication mode, all configured repositories, rate-limit state, private/inaccessible distinctions and metadata completeness.
- [ ] Chromium and Safari iOS results recorded separately from mocked CI tests.
- [ ] No secret values, personal tokens or sensitive response payloads appear in logs/artifacts.

## Optional security signal — Zscaler IaC Security Scan

**Policy: OPTIONAL / NON-BLOCKING.** Zscaler IaC Security Scan is a supplemental security signal, not a required release gate.

- Run it when the Zscaler integration and its encrypted credentials are available.
- Missing `ZSCANNER_CLIENT_ID` or `ZSCANNER_CLIENT_SECRET`, provider outage, rate limit, or scanner workflow failure must be reported as `SKIPPED` or `ADVISORY-FAILED`; it must not fail the required CI/release gate.
- When it runs, preserve the scan result, timestamp, commit SHA, findings summary and scanner link/artifact where available.
- Surface findings for human review and remediation tracking. Non-blocking does not mean suppressing, deleting or misrepresenting findings.
- Do not place credentials in repository variables that are exposed to builds, source files, logs, artifacts or chat. Use the provider's encrypted secret store.
- Do not change Zscaler credentials, policy, account configuration or paid plan as part of this checklist.

## Evidence format

For every check record:

| Field | Required value |
|---|---|
| Commit | Full SHA |
| Check | Exact workflow/job/route name |
| State | PASS / FAIL / BLOCKED / NOT RUN / SKIPPED / ADVISORY-FAILED |
| Evidence | Run ID, URL, artifact, HTTP status or concise output |
| Timestamp | UTC timestamp |
| Notes | Scope, failure reason and next action |

A successful build is not proof of deployment; deployment is not proof of HTTP health; health is not proof of end-to-end behavior. Do not carry evidence from a different commit forward unless the tree and relevant configuration are proven identical.

## Preview and safety boundaries

- Preview-first; verify the exact Worker name and isolated D1 binding from the selected Wrangler config.
- Do not deploy Production, change DNS/custom domains, mutate Production secrets, run D1 migrations, merge a PR, write to `main`, or incur paid services without separate explicit authorization for that exact action.
- Never request, print, commit, or echo secret values. Refer only to secret names and the encrypted provider settings location.
- Do not claim registry authentication until the Preview runtime reports the authenticated mode and a fresh response verifies the configured repositories.
- Do not claim Production readiness while any required gate is FAIL or BLOCKED.

## Final release decision

Release readiness is determined only by required gates. Zscaler scan state is reported separately and cannot change the required-gate result. If all required gates pass while Zscaler is skipped or fails, the release candidate may still be marked ready, with the Zscaler result and any findings disclosed as an advisory.

## Operations orchestration skill source

The draft orchestration skill for the private Plugin Creator package is maintained at [`docs/plugin-skills/opeclax-operations-orchestration/SKILL.md`](plugin-skills/opeclax-operations-orchestration/SKILL.md). It defines execution order, registry credential hygiene, evidence states and the non-blocking Zscaler policy.
