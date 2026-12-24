// src/app/(authenticated)/agent-builder/page.tsx
/**
 * The Agents area lands on chat once an agent exists, since that is what most
 * people come for. Before any agent exists, it lands on setup to create one.
 */
import { redirect } from "next/navigation";
import { listAgents } from "@/features/agent-builder/lib/agent-store";

export const dynamic = "force-dynamic";

export default async function AgentBuilderPage() {
  const agents = await listAgents();
  redirect(agents.length > 0 ? "/chat/agents" : "/agent-builder/setup");
}
