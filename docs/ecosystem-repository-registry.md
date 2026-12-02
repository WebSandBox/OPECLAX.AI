# OPECLAX.AI Ecosystem Repository Registry

This registry connects the requested repositories to OPECLAX.AI without collapsing their independent source, release or security boundaries.

## Architecture

- **OPECLAX.AI** is the developer portal and registry presentation surface.
- **OKK / docs-developer-tools** owns its developer-platform documentation and related runtime contracts.
- **OPECLAX Pages Preview** is a static presentation surface only.
- **OCodeJS** owns utility, CLI catalogue, workspace, Studio and public Control Center projects.
- **Velclaw** contributes related OCode.js and AI SDK examples.
- **gh-aw** and **roadmap** are engineering references, not runtime dependencies or OPECLAX-owned product services.

## Repository directory

| Repository | Responsibility | Integration stance |
|---|---|---|
| [zskbot/docs-developer-tools](https://github.com/zskbot/docs-developer-tools) | OKK developer docs and tools | Canonical documentation companion; link to source contracts |
| [zskbot/OPECLAX-PAGES-PREVIEW](https://github.com/zskbot/OPECLAX-PAGES-PREVIEW) | Static ecosystem review surface | Static public information only |
| [OCodejs/OCODEJS](https://github.com/OCodejs/OCODEJS) | TypeScript utility library | Candidate dependency after package/license/release verification; README says not yet published to npm |
| [OCodejs/ocodejs.github.io](https://github.com/OCodejs/ocodejs.github.io) | OCodeJS Control Center and technical docs | Link documented staging/read-only interfaces; status claims remain evidence-based |
| [zskbot/gh-aw](https://github.com/zskbot/gh-aw) | GitHub Agentic Workflows source/fork | Reference until fork provenance, pinned version, permissions and safe-output policy are reviewed |
| [zskbot/roadmap](https://github.com/zskbot/roadmap) | GitHub public roadmap repository/mirror | Release-phase taxonomy reference; not the OPECLAX product roadmap |
| [OCodejs/cli-hub](https://github.com/OCodejs/cli-hub) | CLI/TUI catalogue and local-first workspace | Link/catalogue integration; no remote execution or deployment implied |
| [OCodejs/eve-chat-template](https://github.com/OCodejs/eve-chat-template) | Eve agent chat template | UX/architecture reference; Vercel/Neon/Upstash path is not adopted |
| [Velclaw/jev-and-ai-sdk](https://github.com/Velclaw/jev-and-ai-sdk) | Jev + AI SDK form-routing example | Reference only; AI Gateway/model calls require separate provider and cost approval |
| [OCodejs/codespaces](https://github.com/OCodejs/codespaces) | Cloud workspace dashboard | Link to documented contract; current UI handoff is not Codespaces API management |
| [OCodejs/studio](https://github.com/OCodejs/studio) | OCodeJS Studio | Pending verification; README alone does not establish capabilities |
| [Velclaw/ocode.js](https://github.com/Velclaw/ocode.js) | OCode.js utility-library repository | Reconcile with OCodejs/OCODEJS before selecting one canonical package |

The supplied zskbot/gh-aw URL appeared twice and is listed once.

## Runtime metadata authentication

The live read-only endpoint is `GET /api/ecosystem/repositories`; its implementation reads `GITHUB_READ_TOKEN` from the server-side Worker environment and never needs to expose that value to the browser. Repository, commit and workflow metadata are cached for 900 seconds.

The current registry contains 12 repositories: 11 public and one private, `OCodejs/eve-chat-template`. An authenticated GitHub lookup confirmed that private repository exists. When the Worker has no read token, public API rate limits can leave the registry incomplete and GitHub may return 404 for the private repository. Do not interpret that unauthenticated 404 as deletion.

For complete Preview verification, configure `GITHUB_READ_TOKEN` as an encrypted secret on the isolated Preview Worker only. Use a least-privilege credential that can read the private registry repository and public metadata; grant read-only Metadata and Contents access, and Actions read-only access only if workflow metadata is required. Never place token values in Wrangler configuration, source, static assets, logs, browser responses or chat. Re-run the Preview registry check and require all 12 intended entries to return default branch, update timestamp and latest commit SHA. No Production secret or deployment change is included.

Latest observed Preview snapshot (2026-12-01): 5/12 complete metadata records; six requests were rate-limited and the private repository returned unauthenticated 404. The endpoint reported `authentication: unauthenticated`. This is a known credential/configuration blocker, not evidence that the private repository was removed.

## Integration phases

1. **Catalogued (this change):** repository ownership, purpose, links, status and guardrails are represented in the portal.
2. **Read-only discovery:** add repository metadata refresh, default branch/last commit/CI state and documented service endpoints with source timestamps.
3. **Capability adapters:** implement server-side adapters only where documented APIs, authorization scopes, ownership and audit controls are verified.
4. **Controlled operations:** enable selected writes behind explicit confirmation and Preview-only policy.
5. **Production:** separate approval for Production credentials, deployments, DNS, migrations and release promotion.

## Safety and status rules

- A repository link is not proof of a live integration.
- A README or source file is not proof of deployment or operational readiness.
- Never copy secrets, session cookies, API keys or privileged code into client or static Pages output.
- Do not execute CLI commands or repository-provided code from the browser.
- Keep agentic automation read-only by default; deterministic CI remains authoritative for build, test and deploy.
- Do not adopt Vercel, Neon, Upstash, paid AI Gateway calls or external model providers without separate cost and architecture approval.
- Keep all work on the existing PR branch and Preview. No main changes, merge, GitHub Release, Production deploy or DNS change is included.

## Evidence reviewed

Repository READMEs and metadata were inspected for all listed projects on 2026-12-01. OCodejs/studio has only a minimal README, so its capabilities remain **Pending verification**. The two OCode.js utility repositories overlap and must be reconciled before adding a package dependency.
