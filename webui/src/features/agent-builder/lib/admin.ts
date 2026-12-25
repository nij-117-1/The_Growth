// src/features/agent-builder/lib/admin.ts
/**
 * Agents are shared by everyone, so only administrators may change them.
 * Server only. Returns the identity, or null for a signed-in user without the role.
 */
import "server-only";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const ADMIN_ONLY_ERROR = "Only administrators can change agents.";

export async function agentAdmin() {
  const identity = await validateIdentity();
  return hasAdminRole(identity.groups) ? identity : null;
}
