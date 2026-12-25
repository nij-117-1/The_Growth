/**
 * Administrators land on the builder. Everyone else lands on chat once an agent
 * exists, since they can only use agents, and on the agent list before that.
 */
import { redirect } from "next/navigation";
import { listAgents } from "@/features/agent-builder/lib/agent-store";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function AgentBuilderPage() {
  const identity = await validateIdentity();
  const toChat = !hasAdminRole(identity.groups) && (await listAgents()).length > 0;
  redirect(toChat ? "/chat/agents" : "/agent-builder/setup");
}
