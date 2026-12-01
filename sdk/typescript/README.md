# @opeclax/sdk

Zero-dependency TypeScript client for the OPECLAX.AI Developer API.

## Build

Run npm install and npm run build from sdk/typescript.

## Use

Import OpeclaxClient from @opeclax/sdk, then instantiate it with baseUrl and an API key supplied through your runtime secret manager.

The SDK supports health checks, the authenticated Echo API, AI Gateway, usage summary and audit feed. Bearer operations require the corresponding echo:write or ai:execute scope. Usage and audit endpoints require a browser session; pass a custom fetch implementation configured for that session when using those methods.

Errors are thrown as OpeclaxApiError and expose HTTP status, optional API error code, request ID and the original Response.

The SDK does not persist credentials or make production deployment decisions.