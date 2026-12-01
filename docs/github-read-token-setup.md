# GitHub read-only registry token setup

This guide is for the isolated OPECLAX Preview Worker only.

## Why the current token is blocked

The Preview registry reached GitHub successfully and confirmed token authentication, but the OCodejs organization returned HTTP 403 because it blocks classic personal access tokens whose lifetime exceeds 366 days. This is an organization policy denial, not a rate limit and not evidence that repositories are missing.

The registry now sends the Worker token only to repository entries explicitly marked private. Public repositories are queried without credentials.

## Create the replacement fine-grained token

1. Open GitHub **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Set **Resource owner** to `OCodejs`.
3. Set **Repository access** to **Only select repositories** and select `eve-chat-template`.
4. Grant only these repository permissions:
   - **Metadata: Read-only** (required).
   - **Contents: Read-only** (default branch and latest commit metadata).
   - **Actions: Read-only** (latest workflow run metadata).
5. Choose a short expiry, such as 90 days or 1 year.
6. Generate the token. If its status is **Pending approval**, ask an OCodejs organization owner to approve it before testing.

Do not grant Contents write, Actions write, Administration, or organization-wide permissions.

## Replace the Worker secret

1. Open the Cloudflare Dashboard and select the account that contains Worker `opeclax-pr1-c67178a-preview`.
2. Open **Workers & Pages → opeclax-pr1-c67178a-preview → Settings → Variables and Secrets**.
3. Replace the existing `GITHUB_READ_TOKEN` value using the **Secret** type (not a plain-text variable).
4. Save the change. Do not paste the token into GitHub source, workflow YAML, issue comments, logs, or ChatGPT.

## Re-run the read-only check

Open the repository's **Actions → Preview Runtime Registry Verification → Run workflow** and select branch `chore/zscaler-nonblocking-release-policy`.

A passing result requires:
- `GET /api/health` returns HTTP 200 and `operational`.
- `GET /api/ecosystem/repositories` returns HTTP 200.
- Authentication reports `read-only-token`.
- All 12 configured repositories are present and readable.
- No rate-limit, forbidden, missing-public, private-access-denied, or unexpected-repository entries remain.

The workflow prints repository names and sanitized error categories only; it must never print credential values.

## Safety boundary

This procedure changes one encrypted secret on the isolated Preview Worker. It does not deploy Production, change DNS, run D1 migrations, merge a pull request, or modify the `main` branch.
