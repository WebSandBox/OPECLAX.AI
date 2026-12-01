export function isAllowedOrigin(requestUrl: string, originHeader: string | null, configuredOrigin?: string): boolean {
  if (!originHeader) return true;

  let requestOrigin: string;
  try {
    requestOrigin = new URL(requestUrl).origin;
  } catch {
    return false;
  }

  // The request's actual origin is authoritative for isolated Preview hosts.
  // APP_ORIGIN remains an additional explicitly configured canonical origin.
  if (originHeader === requestOrigin) return true;
  if (!configuredOrigin) return false;

  try {
    return originHeader === new URL(configuredOrigin).origin;
  } catch {
    return false;
  }
}

export function clientIpFromHeaders(headers: Headers): string {
  // Cloudflare overwrites this header at the edge; prefer it over client-forwarded values.
  const cloudflareIp = headers.get("cf-connecting-ip")?.trim();
  if (cloudflareIp) return cloudflareIp;

  const forwardedIp = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwardedIp) return forwardedIp;

  return headers.get("x-real-ip")?.trim() || "unknown";
}
