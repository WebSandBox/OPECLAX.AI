import { AIProviderError } from "./types";

export type GatewayProvider = "openai" | "claude" | "codex";
export type GatewayTask = "chat" | "code" | "reasoning" | "writing";
export type GatewayEnv = {
  OPCLAX_AI_ENABLED?: string;
  OPENAI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  OPENAI_MODEL?: string;
  ANTHROPIC_MODEL?: string;
  OPENAI_CODEX_MODEL?: string;
  ANTHROPIC_VERSION?: string;
};
export type GatewayResult = { provider: GatewayProvider | "fusion"; model: string; output: string; fallbackFrom?: GatewayProvider };
type GatewayOptions = { env?: GatewayEnv; fetcher?: typeof fetch; timeoutMs?: number };

const DEFAULT_MODELS = { openai: "gpt-6.2-sol", claude: "claude-opus-5-5", codex: "gpt-5.3-codex" } as const;

function readGatewayEnv(): GatewayEnv {
  return {
    OPCLAX_AI_ENABLED: process.env.OPCLAX_AI_ENABLED,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    OPENAI_MODEL: process.env.OPENAI_MODEL,
    ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL,
    OPENAI_CODEX_MODEL: process.env.OPENAI_CODEX_MODEL,
    ANTHROPIC_VERSION: process.env.ANTHROPIC_VERSION
  };
}

export function gatewayStatus(config?: GatewayEnv) {
  const env = config ?? readGatewayEnv();
  const openaiConfigured = Boolean(env.OPENAI_API_KEY);
  const claudeConfigured = Boolean(env.ANTHROPIC_API_KEY);
  return {
    enabled: env.OPCLAX_AI_ENABLED === "true",
    providers: [
      { id: "openai", name: "OpenAI", configured: openaiConfigured, model: env.OPENAI_MODEL || DEFAULT_MODELS.openai },
      { id: "claude", name: "Claude", configured: claudeConfigured, model: env.ANTHROPIC_MODEL || DEFAULT_MODELS.claude },
      { id: "codex", name: "Codex", configured: openaiConfigured, model: env.OPENAI_CODEX_MODEL || DEFAULT_MODELS.codex, sharedCredential: "OPENAI_API_KEY" }
    ]
  };
}

class RemoteProviderError extends AIProviderError {
  readonly httpStatus?: number;
  constructor(message: string, providerId: GatewayProvider, httpStatus?: number) {
    super(message, { code: "REMOTE_PROVIDER_ERROR", providerId, retryable: httpStatus === undefined || httpStatus === 408 || httpStatus === 429 || httpStatus >= 500 });
    this.httpStatus = httpStatus;
  }
}

function extractOpenAIText(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const value = payload as { output_text?: unknown; output?: Array<{ content?: Array<{ type?: string; text?: string }> }> };
  if (typeof value.output_text === "string") return value.output_text.trim();
  return (value.output ?? []).flatMap((item) => item.content ?? [])
    .filter((part) => part.type === "output_text" && typeof part.text === "string")
    .map((part) => part.text).join("\n").trim();
}


export type ProviderRequestContext = {
  apiKey: string;
  model: string;
  prompt: string;
  system?: string;
  signal: AbortSignal;
  env: GatewayEnv;
};

export type ProviderAdapter = {
  id: GatewayProvider;
  endpoint: string;
  credential(env: GatewayEnv): string | undefined;
  model(env: GatewayEnv): string;
  request(context: ProviderRequestContext): RequestInit;
  parse(payload: unknown): string;
};

function openAiRequest(context: ProviderRequestContext): RequestInit {
  return {
    method: "POST",
    signal: context.signal,
    headers: { "content-type": "application/json", authorization: "Bearer " + context.apiKey },
    body: JSON.stringify({
      model: context.model,
      input: context.system
        ? [{ role: "system", content: context.system }, { role: "user", content: context.prompt }]
        : context.prompt,
      max_output_tokens: 1536,
      store: false
    })
  };
}

function claudeRequest(context: ProviderRequestContext): RequestInit {
  return {
    method: "POST",
    signal: context.signal,
    headers: {
      "content-type": "application/json",
      "x-api-key": context.apiKey,
      "anthropic-version": context.env.ANTHROPIC_VERSION || "2026-10-21"
    },
    body: JSON.stringify({
      model: context.model,
      max_tokens: 1536,
      ...(context.system ? { system: context.system } : {}),
      messages: [{ role: "user", content: context.prompt }]
    })
  };
}

function extractClaudeText(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const value = payload as { content?: Array<{ type?: string; text?: string }> };
  return (value.content ?? []).filter((part) => part.type === "text")
    .map((part) => part.text ?? "").join("\\n").trim();
}

const PROVIDER_ADAPTERS: Record<GatewayProvider, ProviderAdapter> = {
  openai: {
    id: "openai",
    endpoint: "https://api.openai.com/v1/responses",
    credential: (env) => env.OPENAI_API_KEY,
    model: (env) => env.OPENAI_MODEL || DEFAULT_MODELS.openai,
    request: openAiRequest,
    parse: extractOpenAIText
  },
  codex: {
    id: "codex",
    endpoint: "https://api.openai.com/v1/responses",
    credential: (env) => env.OPENAI_API_KEY,
    model: (env) => env.OPENAI_CODEX_MODEL || DEFAULT_MODELS.codex,
    request: openAiRequest,
    parse: extractOpenAIText
  },
  claude: {
    id: "claude",
    endpoint: "https://api.anthropic.com/v1/messages",
    credential: (env) => env.ANTHROPIC_API_KEY,
    model: (env) => env.ANTHROPIC_MODEL || DEFAULT_MODELS.claude,
    request: claudeRequest,
    parse: extractClaudeText
  }
};

export function getProviderAdapter(provider: GatewayProvider): ProviderAdapter {
  return PROVIDER_ADAPTERS[provider];
}

export function listProviderAdapters(): GatewayProvider[] {
  return Object.keys(PROVIDER_ADAPTERS) as GatewayProvider[];
}

async function callRemote(
  provider: GatewayProvider,
  prompt: string,
  system: string | undefined,
  env: GatewayEnv,
  fetcher: typeof fetch,
  timeoutMs = 30_000
): Promise<GatewayResult> {
  const adapter = getProviderAdapter(provider);
  const apiKey = adapter.credential(env);
  if (!apiKey) throw new RemoteProviderError(provider + " is not configured on this Preview.", provider);
  const model = adapter.model(env);
  const signal = AbortSignal.timeout(timeoutMs);

  let response: Response;
  try {
    response = await fetcher(adapter.endpoint, adapter.request({
      apiKey, model, prompt, system, signal, env
    }));
  } catch {
    if (signal.aborted) throw new RemoteProviderError(provider + " request timed out after " + timeoutMs + "ms.", provider, 408);
    throw new RemoteProviderError(provider + " could not be reached.", provider);
  }

  if (!response.ok) {
    const retryableStatus = response.status === 408 || response.status === 429 || response.status >= 500;
    throw new RemoteProviderError(
      provider + " request failed (" + response.status + ")" + (retryableStatus ? "; controlled fallback may continue" : "") + ".",
      provider,
      response.status
    );
  }

  const payload = await response.json().catch(() => null);
  const output = adapter.parse(payload);
  if (!output) throw new RemoteProviderError(provider + " returned an empty text response.", provider);
  return { provider, model, output };
}

export async function executeUnifiedAI(input: { provider: "auto" | "fusion" | GatewayProvider; task: GatewayTask; prompt: string; system?: string }, options: GatewayOptions = {}): Promise<GatewayResult> {
  const env = options.env ?? readGatewayEnv();
  const fetcher = options.fetcher ?? fetch;
  const timeoutMs = Math.max(1, Math.min(options.timeoutMs ?? 30_000, 120_000));
  if (env.OPCLAX_AI_ENABLED !== "true") throw new RemoteProviderError("The OPCLAX.AI remote gateway is disabled for this Preview.", input.provider === "claude" ? "claude" : "openai");
  if (input.provider === "fusion") {
    const fusionProviders: GatewayProvider[] = ["openai", "claude", "codex"];
    const missing = fusionProviders.filter((provider) => provider === "claude" ? !env.ANTHROPIC_API_KEY : !env.OPENAI_API_KEY);
    if (missing.length) throw new RemoteProviderError("Fusion needs all three model profiles configured: " + missing.join(", ") + ".", missing[0]);
    const results = await Promise.all(fusionProviders.map((provider) => callRemote(provider, input.prompt, input.system, env, fetcher, timeoutMs)));
    const output = results.map((item) => "### " + item.provider.toUpperCase() + " / " + item.model + "\n\n" + item.output).join("\n\n---\n\n");
    return { provider: "fusion", model: "OPCLAX-FUSION / 3-MODEL PANEL", output };
  }
  const order: GatewayProvider[] = input.provider === "auto" ? input.task === "code" ? ["codex", "openai", "claude"] : ["openai", "claude"] : [input.provider];
  const available = order.filter((provider) => provider === "claude" ? Boolean(env.ANTHROPIC_API_KEY) : Boolean(env.OPENAI_API_KEY));
  if (!available.length) throw new RemoteProviderError("No remote provider is configured. Add the required Cloudflare Worker secrets first.", order[0]);
  let lastError: unknown, fallbackFrom: GatewayProvider | undefined;
  for (const provider of available) {
    try {
      const result = await callRemote(provider, input.prompt, input.system, env, fetcher, timeoutMs);
      return { ...result, ...(fallbackFrom ? { fallbackFrom } : {}) };
    } catch (error) {
      lastError = error;
      const retryable = error instanceof AIProviderError && error.retryable;
      if (!retryable || provider === available[available.length - 1]) throw error;
      fallbackFrom = provider;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("No remote AI provider completed the request.");
}
