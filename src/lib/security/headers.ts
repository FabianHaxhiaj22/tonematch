/**
 * The headers every response carries (SPEC §12, D-057). Imported by next.config.ts, so keep this
 * free of path aliases.
 *
 * Why scripts and styles allow 'unsafe-inline': Next writes inline scripts into each prerendered
 * page. Nonces don't work with Partial Prerendering (`cacheComponents`), and its SRI hashes cover
 * script files only. `connect-src 'self'` still stops a script from sending data elsewhere with
 * fetch, XHR, beacons or WebSockets. 'wasm-unsafe-eval' is what MediaPipe needs (R-001).
 */
import { ALLOW_INDEXING, HSTS_MAX_AGE_S } from "./config";

export type Header = { key: string; value: string };

function contentSecurityPolicy(dev: boolean): string {
  // `next dev` needs eval for its error overlay and refresh; production doesn't.
  const evalInDev = dev ? ["'unsafe-eval'"] : [];
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", ...evalInDev],
    "style-src": ["'self'", "'unsafe-inline'"],
    // blob: the chosen photo and the share card; data: small inline images.
    "img-src": ["'self'", "blob:", "data:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "worker-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  // No upgrade-insecure-requests: WebKit would upgrade http://localhost, and HSTS covers hosting.
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
}

export function securityHeaders({ dev }: { dev: boolean }): Header[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(dev) },
    // Site-wide, not per route: client-side navigation keeps the first document's policy (SPEC §12).
    { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Strict-Transport-Security", value: `max-age=${HSTS_MAX_AGE_S}` },
    ...(ALLOW_INDEXING ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
  ];
}
