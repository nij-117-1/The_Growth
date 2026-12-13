// src/app/(authenticated)/chat/page.tsx
/**
 * Chat for end users. Same conversations as Agent Builder's chat page, but
 * outside the Agent Builder shell, so setup, providers, policies, traces, and
 * approvals are not shown.
 */
import { ChatWorkspace, type ChatAgentOption } from "@/features/agent-builder/components/chat/chat-workspace";
import { listA2AAgents } from "@/features/agent-builder/lib/a2a-agent-store";
import { listAgents } from "@/features/agent-builder/lib/agent-store";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const [agents, remoteAgents] = await Promise.all([listAgents(), listA2AAgents()]);

  const options: ChatAgentOption[] = [
    ...agents.map(({ id, name, model, memoryEnabled }) => ({ id, name, model, memoryEnabled, kind: "agent" as const })),
    ...remoteAgents.map(({ id, name }) => ({ id, name, model: "A2A", memoryEnabled: false, kind: "a2a" as const })),
  ];

  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <ChatWorkspace agents={options} noAgentsHint="No agents are available yet. Ask an administrator to add one." />
    </main>
  );
}
