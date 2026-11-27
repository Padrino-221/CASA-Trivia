// Next.js can construct nextUrl with its internal bind hostname. The incoming
// Host header describes the browser-facing authority for direct requests.
// Reverse-proxy deployments can pin their external origin with APP_ORIGIN.
export function isAllowedOrigin(
  origin: string | null,
  host: string | null,
  protocol: string,
  configuredOrigin?: string,
) {
  if (!origin) return false;
  try {
    const supplied = new URL(origin);
    if (!['http:', 'https:'].includes(supplied.protocol) || supplied.origin !== origin) return false;
    if (configuredOrigin) {
      const configured = new URL(configuredOrigin);
      return ['http:', 'https:'].includes(configured.protocol) && supplied.origin === configured.origin;
    }
    if (!host || !['http:', 'https:'].includes(protocol)) return false;
    const expected = new URL(`${protocol}//${host}`);
    if (expected.host !== host.toLowerCase() || expected.username || expected.password || expected.pathname !== '/')
      return false;
    return supplied.origin === expected.origin;
  } catch {
    return false;
  }
}
