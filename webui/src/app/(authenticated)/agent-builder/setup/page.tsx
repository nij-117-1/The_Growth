// src/app/(authenticated)/agent-builder/setup/page.tsx
/**
 * My agents: the Agent Builder home. Lists saved agents and leads to the editor.
 * Each card also shows the signed-in user's last chat with the agent
 * and whether its model profile has changed since the agent was saved.
 */
import { Bot } from "lucide-react";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";
import { AgentsManager, type AgentActivity } from "@/features/agent-builder/components/agents-manager";
import { PersonalAgents } from "@/features/agent-builder/components/personal/personal-agents";
import { PrebuiltAgents } from "@/features/agent-builder/components/prebuilt-agents";
import { importPersonas } from "@/features/agent-builder/lib/personal-import";
import { personalState } from "@/features/agent-builder/lib/personal-store";
import { loadPrebuiltCards } from "@/features/agent-builder/lib/prebuilt-cards";
import { listAgents, toPublicAgent } from "@/features/agent-builder/lib/agent-store";
import { listOwnedThreads } from "@/features/agent-builder/lib/chat-threads";
import { loadModelChoices } from "@/features/agent-builder/lib/editor-data";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { hasAdminRole } from "@/features/auth/lib/policy";

export const dynamic = "force-dynamic";

export default async function AgentSetupPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const identity = await validateIdentity();
  const { edit } = await searchParams;
  await importPersonas(identity.username);
  const personal = await personalState(identity.username);
  const isAdmin = hasAdminRole(identity.groups);

  const agentConfigs = await listAgents();
  const agents = agentConfigs.map(toPublicAgent);
  const { profiles } = await loadModelChoices();

  const activityEntries = await Promise.all(
    agentConfigs.map(async (agent): Promise<[string, AgentActivity]> => {
      const threads = await listOwnedThreads(agent.id, identity.username);
      const profile = agent.profileId ? profiles.find((candidate) => candidate.id === agent.profileId) : undefined;
      // The agent copied the profile when it was saved. A newer profile edit means the copy is stale.
      const profileChanged = Boolean(
        profile?.updatedAt && agent.profileUpdatedAt && profile.updatedAt > agent.profileUpdatedAt,
      );
      return [agent.id, { lastChatAt: threads[0]?.updatedAt ?? null, profileChanged }];
    }),
  );
  const activity = Object.fromEntries(activityEntries);
  const prebuilt = await loadPrebuiltCards(identity.username);

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={Bot}
        title={isAdmin ? "My agents" : "Agents"}
        description={
          isAdmin
            ? "An agent is an AI assistant you set up once for a job: tell it what to do, test it, then use it in Chat."
            : "AI assistants set up for particular jobs. Pick one and chat with it."
        }
      />

      <AgentsManager agents={agents} activity={activity} isAdmin={isAdmin} />

      <div className="mt-8">
        <PersonalAgents
          key={edit ?? ""}
          agents={personal.agents}
          defaultAgentId={personal.defaultAgentId}
          editId={typeof edit === "string" ? edit : undefined}
        />
      </div>

      <div className="mt-8">
        <PrebuiltAgents agents={prebuilt} />
      </div>
    </div>
  );
}
