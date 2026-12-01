<p align="center">
  <img src="assets/opeclax-banner.svg" alt="OPECLAX.AI — Open Developer Infrastructure" width="100%" />
</p>

<p align="center">
  Open developer infrastructure for API documentation, developer identity, API keys, usage metering and experimental code-completion workflows.
</p>

<p align="center">
  <a href="https://github.com/WebSandBox/OPECLAX.AI">GitHub repository</a> ·
  <a href="openapi/opeclax.v1.yaml">OpenAPI 3.1</a> ·
  <a href="wiki/README.md">Project Wiki</a> ·
  <a href="docs/ecosystem-repository-registry.md">Ecosystem Registry</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="SECURITY.md">Security</a>
</p>

---

## What is OPECLAX.AI?

OPECLAX.AI is the product identity and `https://opeclax.ai` is the selected public domain. DNS records and custom-domain routing are intentionally unchanged by this repository rebrand. Existing Cloudflare Worker names, D1 resource identifiers, API-key prefixes and other `okk`-prefixed runtime identifiers remain compatibility names until a separately reviewed infrastructure migration; no database schema or Production resource is changed here.

OPECLAX.AI is an open-source developer portal and API platform. The repository contains a Next.js application, a static GitHub Pages review surface, Cloudflare Workers Preview configuration, API documentation and security-focused developer workflows.

The application code includes:

- A public documentation catalogue with Markdown detail pages.
- Developer registration and login with signed HTTP-only sessions.
- API key creation, listing and revocation; raw key material is shown only once.
- Scope-protected API routes, rate limiting, usage metrics and audit events.
- An administrator-protected documentation editor and category APIs.
- A browser-only terminal simulator for safe, predefined examples.

**Current execution map:** the active delivery contract is [the ten-workstream plan](docs/opeclax-10-workstreams.md), with the [Preview verification matrix](docs/preview-verification-matrix.md). The earlier seven-project document is retained as the initial foundation grouping; it does not replace the current ten-workstream scope.

**Important:** feature presence in the repository is not the same as a verified live service. CI and runtime checks must pass before any feature is described as production-ready. The current release policy is Preview-first; no Production deployment, custom domain or DNS route is part of this work.

## Architecture

```mermaid
flowchart TB
  U[Visitors and developers] --> WEB[Next.js 15 portal]
  ADM[Administrators] --> WEB
  WEB --> API[Next.js route handlers]
  API --> AUTH[Sessions and identity]
  API --> KEY[API key lifecycle]
  API --> DOC[Documentation engine]
  API --> METER[Usage and rate limits]
  AUTH --> D1[(Cloudflare D1)]
  KEY --> D1
  DOC --> D1
  METER --> D1
  API --> ECHO[Authenticated Echo API]
  WEB --> SIM[Browser terminal simulator]
```

### Runtime and data

| Layer | Current repository configuration |
|---|---|
| Web application | Next.js 15 App Router |
| Edge runtime | Cloudflare Workers through OpenNext |
| Preview database | Dedicated Cloudflare D1 database |
| ORM / adapter | Prisma 6.19.0 with D1 adapter |
| API contract | OpenAPI 3.1 at `openapi/opeclax.v1.yaml` |
| Static review surface | Root `index.html` for GitHub Pages |
| Production | Not configured by this Preview workflow |

The default Wrangler configuration retains the legacy `okk` Worker and `okk-preview-isolated` D1 binding for compatibility. The PR-specific isolated Preview configuration (`wrangler.pr1-preview.jsonc`) targets Worker `opeclax-pr1-c67178a-preview` and the dedicated D1 database `opeclax-pr1-c67178a-preview` (`d5e01c47-658f-4ed3-89c7-7c2189af8819`), bound as `DB`; the migration configuration points to the same database. A schema-parity audit recorded the seven application tables, eight expected indexes, one Getting Started category seed, zero foreign-key violations and no user/API-key/usage data. The initial `0001_initial.sql` baseline is recorded in the D1 migration ledger; do not reapply it. Future schema changes must use separately reviewed migrations. The PR-specific controlled workflow builds and deploys only this isolated Preview Worker, then checks `/` and `/api/health`. The latest commit still requires its own completed deployment and runtime verification before release. Production deployment and custom-domain routing remain separate approvals. GitHub Pages serves only the static root review page; it cannot run Next.js server routes, authentication or database queries.

Prisma's D1 adapter is a Preview feature, and D1 does not provide PostgreSQL-equivalent transaction guarantees. Critical write paths require additional review and integration testing before Production.

## Feature map

| Area | Repository implementation |
|---|---|
| Public API documentation | Catalogue and Markdown detail pages |
| Developer identity | Registration, login, signed HTTP-only sessions |
| API key management | Create, list, revoke; one-time raw-key display |
| API security | HMAC-SHA256 fingerprints, scopes, expiry and revocation checks |
| Usage | Per-minute rate limiting, metrics and audit events |
| Documentation administration | Admin-only document and category APIs/editor |
| Health | `GET /api/health` |
| Terminal | Safe browser-side command simulator; no server shell |
| OAuth/OIDC, email verification and recovery | Not implemented yet |
| Billing, webhooks and generic reverse-proxy gateway | Not implemented yet |

## ReplitLM and ZeroGPU experiment

The platform also contains a separate, experimental Gradio Space implementation for Replit's `replit-code-v1-3b` model.

- Space source: [`services/replitlm/space/`](services/replitlm/space/)
- Model: [`replit/replit-code-v1-3b`](https://huggingface.co/replit/replit-code-v1-3b)
- Model revision: `cc0a4f17a8d72b71d62ea53cb0e23e4dac352067`
- Planned free compute route: Hugging Face ZeroGPU
- Authorized budget: **USD 0**
- Deployment / live inference: **not yet verified**

ZeroGPU is shared and quota-limited; it is not a dedicated or always-on GPU. The Space must be created under an eligible personal Hugging Face account and tested before it can be called live. A Community GPU Grant is only a request until Hugging Face explicitly approves and allocates hardware.

The ReplitLM Gradio Space does **not** directly implement the platform's separate private FastAPI gateway contract (`GET /health` and `POST /v1/completions`). Do not connect it to the gateway until a reviewed server-side Gradio adapter is implemented and tested. ReplitLM is a code-completion model, not an instruction-tuned support chatbot; the platform documentation assistant remains a separate feature.

Planning and grant documents:

- [Zero-budget deployment plan](docs/replitlm-zero-budget.md)
- [Community GPU Grant application pack](docs/replitlm-community-gpu-grant.md)

## API routes

| Method | Path | Access |
|---|---|---|
| GET | `/api/health` | Public |
| POST | `/api/auth/register` | Public, rate limited |
| POST | `/api/auth/login` | Public, rate limited |
| POST | `/api/auth/logout` | Same-origin |
| GET | `/api/auth/me` | Authenticated session |
| GET / POST | `/api/keys` | Authenticated session |
| DELETE | `/api/keys/:id` | Key owner |
| GET | `/api/usage` | Authenticated session |
| GET | `/api/docs` | Public |
| POST | `/api/docs` | Admin session |
| GET | `/api/docs/:slug` | Public |
| PATCH / DELETE | `/api/docs/:slug` | Admin session |
| GET / POST | `/api/admin/categories` | Admin session |
| POST | `/api/v1/echo` | API key with `echo:write` scope |

The OpenAPI contract is maintained in [`openapi/opeclax.v1.yaml`](openapi/opeclax.v1.yaml).

## Local development

### Requirements

- Node.js 22.12 or later
- npm

### Install and run

```bash
npm install
cp .env.example .env
npm run db:validate
npm run dev
```

The Next.js development server uses the OpenNext Cloudflare development context. To build and run a local Workers-compatible preview:

```bash
npm run cf:build
npm run cf:preview
```

### Preview D1 migrations

The schema is represented by the Prisma model and Wrangler migration files under `migrations/`.

```bash
npm run db:migrate:preview
```

Run migrations only against the dedicated Preview database. Do not run PostgreSQL migrations or `prisma migrate deploy` against D1.

### Remote Preview deployment

Remote Preview builds are created by Cloudflare Workers Builds from the configured feature branch. The Preview build command runs `npm run build && npm run cf:build`, then the Preview deploy command runs `npx wrangler preview`. Do not use `wrangler deploy` or a CLI `--env preview` alias for this workflow; those commands are not the configured Workers Builds Preview deployment path.

Required encrypted Worker secrets:

- `AUTH_SECRET` — independent random value of at least 32 bytes.
- `API_KEY_PEPPER` — a different random value of at least 32 bytes.
- `APP_ORIGIN` — verified Preview origin.

Never commit secrets, `.dev.vars`, API tokens or credentials. Add secrets only through the provider's encrypted secret interface.

The GitHub ecosystem registry also supports an optional read-only Worker secret, `GITHUB_READ_TOKEN`. It is required for complete authenticated metadata across the registry and for reading its private repository entry, `OCodejs/eve-chat-template`. Without it, unauthenticated GitHub API requests can be rate-limited and GitHub may return 404 for private repositories; an unauthenticated 404 is not proof that a repository was deleted. Use a least-privilege credential with read-only repository Metadata and Contents access, plus Actions read access when workflow status metadata is required. Store it only as an encrypted secret on the isolated Preview Worker (`opeclax-pr1-c67178a-preview`) through Cloudflare Dashboard → Workers & Pages → Worker → Settings → Variables and Secrets. Do not put it in Wrangler vars, client code, logs or chat. This secret is optional for core login and API-key functionality and must not be added to Production as part of Preview verification.

## Terminal security boundary

The `/terminal` page is an educational browser-side simulator. It accepts a small allowlist of sample commands and does not forward command text to a server. It does not spawn processes, run npm scripts, access device files, read repository contents or modify GitHub.

A real remote terminal is a separate security-sensitive capability. It would require authenticated isolated containers, per-session authorization, CPU/memory/disk/time quotas, outbound network controls, secret isolation and audit logging. It is not enabled here.

## Security model

- Passwords are stored as bcrypt hashes; raw passwords are not persisted.
- Sessions use signed HTTP-only, SameSite=Lax cookies.
- Authorization roles are reloaded from the database.
- API keys are random; raw key material is displayed once.
- Stored key fingerprints use HMAC-SHA256 and a separate pepper.
- Key expiry and revocation are checked on API calls.
- Mutating browser endpoints validate same-origin requests.
- Administrative operations emit audit events.
- Security headers disable framing and MIME sniffing.

Before Production, the project still needs email verification and recovery, MFA or OIDC for administrators, stronger abuse controls, workerd integration tests, backup/restore procedures, observability alerts and an independent security review.

## Repository layout

```text
assets/                    README banner and project visuals
app/                       Next.js App Router pages and route handlers
app/terminal/              Browser-only terminal simulator
lib/db.ts                  Cloudflare D1 + Prisma adapter
lib/security.ts            Sessions, API keys, rate limits and audit
prisma/schema.prisma       SQLite-compatible Prisma data model
migrations/                Wrangler D1 SQL migrations
openapi/                   OpenAPI 3.1 contract
public/                    Static API contract
services/replitlm/space/   Experimental Gradio ReplitLM Space
docs/                      Architecture, roadmap and deployment plans
wiki/                      Project Wiki: development, architecture and operations handbook
tests/                     Security utility tests
wrangler.jsonc             Worker and Preview binding configuration
wrangler.preview-migrations.jsonc
                           Explicit isolated Preview D1 migration target
index.html                 Static GitHub Pages review surface
```

## Platform workstreams and integrations

- Six-workstream delivery tracker: `/platform` and [`docs/implementation-roadmap-1-6.md`](docs/implementation-roadmap-1-6.md).
- 21st Labs integration directory: `/integrations/21st-labs` and [`docs/21st-labs-integration.md`](docs/21st-labs-integration.md).
- The directory documents 1Code, 21st.dev, 21st MCP (formerly Magic MCP), the 21st Agent SDK and Agent Elements.
- These are integration references and safety contracts, not claims that third-party credentials or hosted runtimes are connected.

## Release policy

Changes are developed on feature branches and reviewed through pull requests. Keep the release in Preview until CI, the Workers runtime build, D1 migrations, health checks, registration/login, API key lifecycle and the sample API have all been verified. Production deployment, DNS changes and PR merges are separate explicit release decisions.

## Contributing

Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request. Use the repository's bug report and feature request templates for project feedback.

## Security reporting

Read [`SECURITY.md`](SECURITY.md) for responsible vulnerability disclosure. Do not publish exploitable security details in public issues.

## License

This repository is licensed under [CC0-1.0](LICENSE).
