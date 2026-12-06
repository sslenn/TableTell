/**
 * Runtime-safe Clerk configuration helpers for Next.js Server Components & Proxy Middleware.
 * 1. Reads dynamic `process.env` keys (bypassing Next.js build-time NEXT_PUBLIC_* inlining).
 * 2. Falls back to `GET ${BACKEND_URL}/api/auth/config` (cached 60s) so even if Coolify only
 *    exposes Clerk keys to the backend container, the frontend still activates Clerk Login,
 *    Google SSO, and Workspace auth protection automatically.
 */

let cachedBackendPublishableKey: { value: string; expiresAt: number } | null = null;

export function getServerClerkPublishableKey(): string {
  const env = process.env as Record<string, string | undefined>;
  const pub = env["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY"]?.trim();
  if (pub) return pub;
  const fallback = env["CLERK_PUBLISHABLE_KEY"]?.trim();
  if (fallback) return fallback;
  const viteFallback = env["VITE_CLERK_PUBLISHABLE_KEY"]?.trim();
  if (viteFallback) return viteFallback;
  return "";
}

export function getServerClerkSecretKey(): string {
  const env = process.env as Record<string, string | undefined>;
  return env["CLERK_SECRET_KEY"]?.trim() || "";
}

export async function resolveServerClerkPublishableKey(): Promise<string> {
  const fromEnv = getServerClerkPublishableKey();
  if (fromEnv) return fromEnv;

  const now = Date.now();
  if (cachedBackendPublishableKey && cachedBackendPublishableKey.expiresAt > now) {
    return cachedBackendPublishableKey.value;
  }

  const env = process.env as Record<string, string | undefined>;
  const backendUrl = (env["BACKEND_URL"]?.trim() || "http://127.0.0.1:8000").replace(/\/+$/, "");

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${backendUrl}/api/auth/config`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as { enabled?: boolean; publishable_key?: string };
      const key = data.enabled && data.publishable_key ? data.publishable_key.trim() : "";
      cachedBackendPublishableKey = { value: key, expiresAt: now + 60_000 };
      return key;
    }
  } catch {
    // Backend unavailable during static build or local startup — fall back cleanly
  }

  return "";
}
