// src/app/(authenticated)/agent-builder/layout.tsx
/**
 * Server layout for the Agent Builder subapp. Auth is handled by the parent
 * (authenticated) layout. This mounts the sidebar shell and shows the admin
 * links only to administrators; those pages check the role again themselves.
 */
import { AgentBuilderLayoutClient } from "@/features/agent-builder/components/agent-builder-layout-client";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { hasAdminRole } from "@/features/auth/lib/policy";

export default async function AgentBuilderLayout({ children }: { children: React.ReactNode }) {
  const identity = await validateIdentity();
  const isAdmin = hasAdminRole(identity.groups);
  return <AgentBuilderLayoutClient isAdmin={isAdmin}>{children}</AgentBuilderLayoutClient>;
}
