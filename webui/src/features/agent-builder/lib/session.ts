// src/features/agent-builder/lib/session.ts
import { validateIdentity } from "@/features/identity/lib/auth-guard";

/** Returns the signed-in username, or null for API callers without a session. */
export async function currentUsername(): Promise<string | null> {
  try {
    // validateIdentity redirects to /login when there is no session. Catching
    // that here lets the API return 401 instead of an HTML redirect.
    const identity = await validateIdentity();
    return identity.username;
  } catch {
    return null;
  }
}
