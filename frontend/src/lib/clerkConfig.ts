/**
 * Runtime-safe Clerk configuration helpers for Next.js Server Components & Proxy Middleware.
 * Uses dynamic bracket lookup on `process.env` so Next.js/webpack never statically inlines
 * an empty string `""` when Clerk keys are injected at container runtime (e.g. Coolify).
 */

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

export function isServerClerkConfigured(): boolean {
  return Boolean(getServerClerkPublishableKey() && getServerClerkSecretKey());
}
