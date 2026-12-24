// src/app/(authenticated)/chat/page.tsx
/**
 * Chat for end users. Same conversations as Agent Builder's chat page, but
 * outside the Agent Builder shell, so setup, providers, policies, traces, and
 * approvals are not shown. Administrators also get an "Edit agent" link. The layout is full-bleed: the chat fills the area
 * below the navbar, and the page padding is removed.
 */
import { ChatWorkspace, type ChatAgentOption } from "@/features/agent-builder/components/chat/chat-workspace";
import { listA2AAgents } from "@/features/agent-builder/lib/a2a-agent-store";
import { listAgents } from "@/features/agent-builder/lib/agent-store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const [agents, remoteAgents, identity] = await Promise.all([listAgents(), listA2AAgents(), validateIdentity()]);

  const options: ChatAgentOption[] = [
    ...agents.map(({ id, name, model, memoryEnabled, description, starters }) => ({
      id,
      name,
      model,
      memoryEnabled,
      description,
      starters,
      kind: "agent" as const,
    })),
    ...remoteAgents.map(({ id, name }) => ({ id, name, model: "A2A", memoryEnabled: false, kind: "a2a" as const })),
  ];

  // The authenticated layout pads <main>; cancel that so the chat fills the window.
  return (
    <div className="-mx-4 -my-6 h-[calc(100svh-var(--navbar-height))] max-md:h-[calc(100dvh-var(--navbar-height)-1px)] sm:-mx-6 sm:-my-8 md:-mx-8 lg:-mx-12">
      <ChatWorkspace agents={options} canEditAgents={identity.groups?.includes("admin") ?? false} noAgentsHint="No agents are available yet. Ask an administrator to add one." />
    </div>
  );
}
