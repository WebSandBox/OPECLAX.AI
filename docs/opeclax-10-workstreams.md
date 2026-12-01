# OPECLAX.AI — Ten parallel delivery workstreams

Date: 2026-11-30

This is the execution contract for the ten workstreams in the single repository `zskbot/OPECLAX.AI`. The workstreams are developed in parallel where dependencies permit, but they share one release gate and one isolated Cloudflare Preview environment. A workstream is not considered complete merely because its UI, route, or design note exists.

## Workstream map

| ID | Workstream | Scope | Existing foundation | Next acceptance gate |
|---|---|---|---|---|
| 01 | Core Platform | Home, Dashboard, Docs, navigation | Home, Dashboard, Docs, support, playground, platform and integrations routes | Responsive navigation and route smoke checks; verify loading, empty, error and authenticated states |
| 02 | AIEngine | Model orchestration, sessions, runtime | Provider-neutral task types, AIEngine, session manager and lifecycle tests | Cancellation, bounded sessions, deterministic provider policy and telemetry regression tests |
| 03 | Provider Registry | Provider inventory, availability, fallback | Registry and capability contracts; local browser provider | Explicit available/downloadable/downloading/unavailable/unsupported/unknown semantics and registry tests |
| 04 | Browser AI Adapters | Seven browser adapters | Translator, LanguageDetector, Summarizer, LanguageModel, Writer, Rewriter and Proofreader mappings | Mock contract tests in CI; separately record real Chromium and Safari iOS compatibility |
| 05 | Unified AI Gateway | OpenAI, Claude, Codex and Fusion | Server-only remote gateway, provider selection, fallback, Fusion and mock tests | Request timeout, bounded input/output, secret-safe errors, explicit opt-in and no paid call in CI |
| 06 | Developer Identity | Login, sessions, API keys, scopes | Registration/login/logout/me, signed cookie sessions, API-key create/revoke and usage | Scoped key issuance, least privilege, ownership checks, session and auth abuse tests |
| 07 | Cloud Infrastructure | Cloudflare Workers, D1, Preview | OpenNext Worker, Preview binding override, isolated D1 config and Preview build pipeline | Preview build + route health + read-only smoke checks; no Production, DNS or migrations |
| 08 | Security & Observability | Rate limits, audit, request fingerprint, monitoring | D1 rate buckets, HMAC-derived IP fingerprint, audit events, request IDs and usage records | Verify abuse paths, avoid logging secrets/PII, exercise limits and make health output non-sensitive |
| 09 | Docs & Integration Hub | OpenAPI, Ask OPECLAX, 21st Labs, SDK | Docs catalogue, Ask assistant, OpenAPI, 21st Labs catalogue and integration routes | Validate OpenAPI against routes, document SDK auth/scopes and distinguish live integrations from reference-only |
| 10 | QA, CI/CD & Release | GitHub, GitLab, Safari, Chromium, security tests | GitHub workflow, unit tests, Socket reports and Cloudflare Preview build integration | Restore GitHub runner allocation; run lint/typecheck/tests/Prisma/OpenNext; record browser matrix and protected release gate |

## Parallel execution lanes

- **Product lane:** 01 + 09 — align Home, Dashboard, Docs, navigation, API reference and integration discovery.
- **AI lane:** 02 + 03 + 04 + 05 — keep local browser AI, provider selection and remote gateway isolated behind explicit capability and credential policy.
- **Identity/security lane:** 06 + 08 — least-privilege API keys, session ownership, rate limits and audit evidence.
- **Infrastructure/quality lane:** 07 + 10 — run the same source through CI and isolated Preview; report runner failures separately from source failures.

These lanes can progress concurrently, but shared files and shared Preview builds must be serialized to avoid lost updates and misleading test evidence.

## Security and cost invariants

1. Remote AI is disabled unless `OPCLAX_AI_ENABLED=true`; credentials remain server-side Worker secrets.
2. CI uses mocked provider responses only. It must not download models, invoke remote inference or require paid services.
3. Browser AI runs locally in the browser runtime; it does not silently forward prompts to a remote service.
4. API keys are shown once, stored as HMAC digests and scoped to explicit capabilities.
5. Preview uses the isolated `okk-preview-isolated` D1 binding. Do not run migrations as part of this delivery wave.
6. No DNS/custom-domain change, Production deployment, Production secret change, database migration or merge is included.
7. Do not claim device fingerprinting: the current request limiter derives a pseudonymous HMAC from the request IP. A privacy-reviewed device signal would be a separate design.
8. External 21st Labs references remain reference-only until the specific API, permissions, compatibility and pricing are verified.

## Shared release gate

A release candidate must have all of the following evidence attached to the same commit:

- Prisma schema validation.
- ESLint and TypeScript checks.
- Unit and security regression tests.
- Next.js production build and OpenNext Worker build.
- Cloudflare isolated Preview build completion.
- HTTP smoke checks for `/`, `/dashboard`, `/docs`, `/api/health`, `/api/ai/gateway` and auth/key routes with expected unauthenticated responses.
- Chromium and Safari iOS browser checks recorded separately from mock CI.
- Active `main` protection requiring PR review and required status checks.

## Optional security signals

Zscaler IaC Security Scan is **OPTIONAL / NON-BLOCKING**. Missing Zscaler credentials, scanner outages, rate limits or scan-job failures must be recorded as `SKIPPED` or `ADVISORY-FAILED`; they do not fail the shared release gate. When available, retain the scan result and disclose findings for review rather than suppressing them. Release readiness is determined by the required gates above, not by Zscaler availability.

The canonical release decision matrix and evidence fields are maintained in [`docs/release-checklist.md`](release-checklist.md).

## Evidence ledger

| Evidence | Current state | Notes |
|---|---|---|
| Browser adapter mock contracts | Added to PR #73 | Real browser checks are not yet recorded |
| Cloudflare Preview build at `8c5d335` | Successful | Precedes expanded adapter test gate |
| Cloudflare Preview build at `70bc043` | Successful | Precedes current test-gated build |
| Cloudflare Preview build at `5055672` | Successful | 76/76 tests, Prisma validation, ESLint (7 warnings), TypeScript, Next.js build and OpenNext build passed; Preview deployed at 2026-11-30T09:40:37Z |
| GitHub Actions runner | Failing before steps start | Latest workflow still has no executed steps; investigate runner allocation separately from source validation |
| GitHub main protection | Not verified active | Do not merge or enable auto-merge |
| Direct HTTP route smoke | Pending | Preview deployment URL is recorded in PR #73; direct HTTP probes were unavailable from the current execution network |
| Dependency audit | Warning | Cloudflare dependency install reported 6 npm audit advisories (1 moderate, 5 high); inspect exact advisory tree before applying upgrades |
| Production / DNS / D1 migration | Not touched | Explicitly outside this scope |

## Delivery rule

Workstreams progress in parallel as implementation slices. A green check on one lane does not certify the others. Update this ledger with commit-specific evidence after every Preview/CI wave.
