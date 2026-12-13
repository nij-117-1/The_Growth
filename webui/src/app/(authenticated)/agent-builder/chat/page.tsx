// src/app/(authenticated)/agent-builder/chat/page.tsx
/**
 * Chat page. Pick a saved agent or a connected A2A agent, then talk to it in its
 * conversations. Conversations are stored per thread in Mastra memory.
 */
import { ChatWorkspace, type ChatAgentOption } from "@/features/agent-builder/components/chat/chat-workspace";
import { listA2AAgents } from "@/features/agent-builder/lib/a2a-agent-store";
import { listAgents } from "@/features/agent-builder/lib/agent-store";

export const dynamic = "force-dynamic";

export default async function AgentChatPage() {
  const [agents, remoteAgents] = await Promise.all([listAgents(), listA2AAgents()]);

  const options: ChatAgentOption[] = [
    ...agents.map(({ id, name, model, memoryEnabled }) => ({ id, name, model, memoryEnabled, kind: "agent" as const })),
    ...remoteAgents.map(({ id, name }) => ({ id, name, model: "A2A", memoryEnabled: false, kind: "a2a" as const })),
  ];

  return (
    <div className="h-[calc(100svh-10rem)] min-h-[28rem] overflow-hidden rounded-xl border shadow-sm">
      <ChatWorkspace agents={options} />
    </div>
  );
}
