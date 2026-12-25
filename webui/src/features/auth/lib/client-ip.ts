// src/features/auth/lib/client-ip.ts
/**
 * The client address for per-IP rate limits.
 *
 * X-Forwarded-For can be forged by any client, so it is read only when TRUST_PROXY=true.
 * Enable that only when a reverse proxy in front of the app overwrites the header on every request.
 * When the address is unknown (no trusted proxy), callers skip the per-IP limit and rely on
 * the per-account limit and the captcha instead.
 */
import "server-only";
import { headers } from "next/headers";

export async function clientIp(): Promise<string | null> {
  if (process.env.TRUST_PROXY !== "true") return null;
  const list = await headers();
  // The nearest proxy appends the address it saw, so the last entry is the one to trust.
  const forwarded = list.get("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean).pop();
  return forwarded || list.get("x-real-ip") || null;
}
