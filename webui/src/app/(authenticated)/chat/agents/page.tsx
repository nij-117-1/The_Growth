// src/app/(authenticated)/chat/agents/page.tsx
/**
 * Chat. Same conversations as Agent Builder's chat page, but outside the Agent
 * Builder shell, so setup, providers, policies, traces, and approvals are not
 * shown. Administrators also get an "Edit agent" link. The layout is full-bleed:
 * the chat fills the window and the page padding is removed.
 */
import { ChatWorkspace, type ChatAgentOption } from "@/features/agent-builder/components/chat/chat-workspace";
import { listA2AAgents } from "@/features/agent-builder/lib/a2a-agent-store";
import { listAgents } from "@/features/agent-builder/lib/agent-store";
import { importPersonas } from "@/features/agent-builder/lib/personal-import";
import { loadPersonalChatOptions, loadPrebuiltChatOptions } from "@/features/agent-builder/lib/prebuilt-chat-options";
import { chatFields } from "@/features/agent-builder/lib/start-form";
import { importTutorSessions } from "@/features/agent-builder/lib/tutor-import";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export default async function AgentChatPage() {
  const [agents, remoteAgents, identity] = await Promise.all([listAgents(), listA2AAgents(), validateIdentity()]);

  await importTutorSessions(identity.username);
  await importPersonas(identity.username);
  const prebuilt = await loadPrebuiltChatOptions(identity.username);
  const personal = await loadPersonalChatOptions(identity.username);
  const options: ChatAgentOption[] = [
    ...prebuilt,
    ...personal.options,
    ...agents.map(({ id, name, model, memoryEnabled, description, starters, startForm, updatedAt, persona }) => ({
      updatedAt,
      id,
      name,
      model,
      memoryEnabled,
      description,
      starters,
      startForm,
      settings: chatFields(undefined, startForm),
      persona: persona === true,
      kind: "agent" as const,
    })),
    ...remoteAgents.map(({ id, name }) => ({ id, name, model: "A2A", memoryEnabled: false, kind: "a2a" as const })),
  ];

  // The authenticated layout pads <main>; cancel that so the chat fills the window.
  return (
    <div className="-mx-4 -my-6 h-[calc(100svh-var(--navbar-height)-var(--chat-bar,0px))] max-md:h-[calc(100dvh-var(--navbar-height)-var(--chat-bar,0px)-1px)] sm:-mx-6 sm:-my-8 md:-mx-8 lg:-mx-12">
      <SetPageTitle title="Chat" />
      <ChatWorkspace agents={options} defaultAgentId={personal.defaultAgentId} canEditAgents={identity.groups?.includes("admin") ?? false} />
    </div>
  );
}
