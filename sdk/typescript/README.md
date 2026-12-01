# @opeclax/sdk

Zero-dependency TypeScript client for the OPECLAX.AI Developer API.

## Build

Run `npm install` and `npm run build` from this directory.

## Use

```ts
import { OpeclaxClient } from "@opeclax/sdk";

const client = new OpeclaxClient({
  baseUrl: "https://YOUR-PREVIEW-HOST",
  apiKey: process.env.OPECLAX_API_KEY
});

const health = await client.health();
const echo = await client.echo({ message: "hello from the SDK" });
console.log(health.status, echo.data.echo);
```

## Client surface

- Health: health()
- API keys: listApiKeys(), createApiKey(), revokeApiKey() (session-authenticated)
- Echo API: echo() (echo:write scope)
- AI Gateway: ai() (ai:execute scope)
- Usage and audit: usage(), audit() (session-authenticated)
- Plugin catalog: listPlugins(), getPlugin()

The SDK sends browser credentials with requests so session-authenticated methods can be used from the same-origin application. Server-side clients should use a scoped API key for bearer-authenticated routes. API keys are never persisted by the SDK.

Errors are thrown as `OpeclaxApiError`, exposing the HTTP status, optional API error code, request ID and original `Response`.
