# Cloudflare Preview verification matrix

Scope: `zskbot/OPECLAX.AI` feature branch only.

## Required checks

| Check | Request / action | Expected result | Safety |
|---|---|---|---|
| Home | `GET /` | HTML response, no redirect to legacy domain | Read-only |
| Dashboard | `GET /dashboard` | Public Preview demo; no account mutation | Read-only |
| Docs | `GET /docs` | Built-in catalogue renders even if D1 is unavailable | Read-only |
| Health | `GET /api/health` | JSON dependency status; 200 only when required dependencies are ready | Read-only |
| Gateway status | `GET /api/ai/gateway` | Provider readiness metadata only; no credential values | Read-only |
| Auth session | `GET /api/auth/me` | 401 without a session | Read-only |
| API keys | `GET /api/keys` | 401 without a session | Read-only |
| Protected API | `POST /api/v1/echo` without bearer key | 401 with request ID | Read-only negative test |
| Ecosystem page | `GET /ecosystem` | Repository catalogue renders | Read-only |
| Ecosystem registry | `GET /api/ecosystem/repositories` | 12/12 intended repositories have branch, update time and latest commit metadata; `authentication` is `read-only-token` | Read-only; credential stays server-side |

## Registry credential prerequisite

The route reads the optional encrypted Worker secret `GITHUB_READ_TOKEN`. For the full 12-repository gate, the credential must be able to read the private registry entry `OCodejs/eve-chat-template` and public repository metadata. Grant only read-only Metadata and Contents permissions; add Actions read-only permission only when workflow metadata is required. Verify the response reports `authentication: read-only-token`. Never print the token or expose it to the browser. An unauthenticated GitHub 404 is ambiguous for private repositories and must not be treated as proof of deletion.

## Disposable end-to-end tests

The controlled Preview workflow may create a disposable account and API key in the isolated Preview D1 database to test registration, login, session lookup, key creation/listing/revocation, authenticated Echo and revoked-key rejection. It must use a generated test password and unique test email, then clean up the test identity and related records. This does not authorize manual real-user registration or API-key creation in the public Preview demo. Record cleanup as a separate result.

## Build gate

The feature Preview build command is:

```sh
npm test && npm run build && npm run cf:build
```

The command validates tests, Next.js and OpenNext output. It does not apply D1 migrations or publish a Production Worker.

## Not permitted in this verification

- No `wrangler d1 migrations apply`.
- No DNS or custom-domain edits.
- No Production deployment, route, traffic or secret changes.
- No unapproved secret changes. Any required Preview credential must be provisioned out-of-band with explicit approval before verification.
- No real remote AI request and no model download.
- No real user data. Only the controlled workflow's disposable E2E identity and keys may be created in isolated Preview, with cleanup verified; no manual public-Preview account or key creation.
- No assumption that a successful build proves route health; HTTP checks are separate evidence.

## Result recording

For every commit, record commit SHA, Preview build ID, build outcome, HTTP status for each route and timestamp. Mark checks as `not run` rather than infer success from a build badge.
