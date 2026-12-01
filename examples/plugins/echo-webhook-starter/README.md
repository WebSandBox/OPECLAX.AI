# Echo Webhook Starter

A minimal server-side reference integration for the OPECLAX.AI Echo API.

## Configure

Set OPECLAX_API_URL to the isolated Preview host and OPECLAX_API_KEY to a key with only the echo:write scope. Never expose the key in browser code or commit it to source control.

## Run

```bash
node index.mjs "hello from the plugin"
```

This starter sends one authenticated request to POST /api/v1/echo and prints only the returned echo value. It does not store credentials or call Production by default.
