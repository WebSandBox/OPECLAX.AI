export type OpeclaxClientOptions = { baseUrl: string; apiKey?: string; fetch?: typeof fetch; headers?: HeadersInit };
export type OpeclaxErrorBody = { error?: { code?: string; message?: string; requestId?: string } };
export class OpeclaxApiError extends Error {
  readonly status: number; readonly code?: string; readonly requestId?: string; readonly response: Response;
  constructor(response: Response, body: OpeclaxErrorBody) {
    super(body.error?.message ?? "OPECLAX API request failed with HTTP " + response.status);
    this.name = "OpeclaxApiError"; this.status = response.status; this.code = body.error?.code;
    this.requestId = body.error?.requestId ?? response.headers.get("x-request-id") ?? undefined; this.response = response;
  }
}
export type EchoInput = { message: string; sentAt?: string };
export type EchoResult = { data: { echo: string; receivedAt: string }; meta: { requestId: string; rateLimit: { limit: number; remaining: number; resetAt: string } } };
export type AiInput = { provider?: "auto" | "fusion" | "openai" | "claude" | "codex"; task?: "chat" | "code" | "reasoning" | "writing"; prompt: string; system?: string };
export type UsageSummary = { totalRequests: number; activeKeys: number; last30Days: { requests: number; successRate: number; averageLatencyMs: number; statusBreakdown?: { successful: number; clientErrors: number; rateLimited: number; serverErrors: number } } };
export type AuditEvent = { id: string; action: string; targetType: string; targetId: string | null; metadata: Record<string, unknown>; createdAt: string };
export type ApiKeySummary = { id: string; name: string; prefix: string; scopes: string[]; rateLimitPerMinute: number; expiresAt: string | null; revokedAt: string | null; createdAt: string };
export type CreateApiKeyInput = { name: string; scopes: Array<"echo:write" | "ai:execute">; rateLimitPerMinute?: number };
export type PluginManifest = { id: string; name: string; version: string; description: string; kind: "example" | "integration"; status: "preview" | "stable" | "deprecated"; requiredScopes: string[]; sourcePath: string; homepage?: string };
export class OpeclaxClient {
  private readonly baseUrl: string; private readonly apiKey?: string; private readonly fetcher: typeof fetch; private readonly headers: HeadersInit;
  constructor(options: OpeclaxClientOptions) { this.baseUrl = options.baseUrl.replace(/\\/+$/, ""); this.apiKey = options.apiKey; this.fetcher = options.fetch ?? fetch; this.headers = options.headers ?? {}; }
  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(this.headers); new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    headers.set("accept", "application/json"); if (this.apiKey) headers.set("authorization", "Bearer " + this.apiKey);
    if (init.body !== undefined && !headers.has("content-type")) headers.set("content-type", "application/json");
    const response = await this.fetcher(this.baseUrl + path, { ...init, headers, credentials: "include", redirect: "error" });
    const body = await response.json().catch(() => ({})) as T & OpeclaxErrorBody;
    if (!response.ok) throw new OpeclaxApiError(response, body); return body;
  }
  health() { return this.request<{ service: string; status: string; checks?: Record<string, unknown> }>("/api/health"); }
  echo(input: EchoInput) { return this.request<EchoResult>("/api/v1/echo", { method: "POST", body: JSON.stringify(input) }); }
  ai(input: AiInput) { return this.request<{ provider: string; model: string; output: string; requestId: string; telemetryStatus?: string }>("/api/ai/gateway", { method: "POST", body: JSON.stringify(input) }); }
  listApiKeys() { return this.request<{ keys: ApiKeySummary[] }>("/api/keys"); }
  createApiKey(input: CreateApiKeyInput) {
    return this.request<{ apiKey: string; key: ApiKeySummary }>("/api/keys", { method: "POST", body: JSON.stringify(input) });
  }
  revokeApiKey(id: string) {
    return this.request<{ ok: true }>("/api/keys/" + encodeURIComponent(id), { method: "DELETE" });
  }
  usage() { return this.request<UsageSummary>("/api/usage"); }
  listPlugins() { return this.request<{ registryVersion: string; readOnly: true; total: number; plugins: PluginManifest[] }>("/api/plugins"); }
  getPlugin(id: string) { return this.request<{ plugin: PluginManifest }>("/api/plugins/" + encodeURIComponent(id)); }
  audit(options: { limit?: number; cursor?: string } = {}) {
    const params = new URLSearchParams(); if (options.limit !== undefined) params.set("limit", String(options.limit)); if (options.cursor) params.set("cursor", options.cursor);
    const query = params.size ? "?" + params.toString() : "";
    return this.request<{ events: AuditEvent[]; page: { limit: number; hasMore: boolean; nextCursor: string | null } }>("/api/audit" + query);
  }
}