// src/app/(authenticated)/agent-builder/setup/page.tsx
/**
 * Agent setup page. Lists saved agents and lets the user create, edit, and
 * delete them. Each row also shows the signed-in user's last chat with the agent
 * and whether its model profile has changed since the agent was saved.
 */
import { Bot } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { AgentsManager, type AgentActivity } from "@/features/agent-builder/components/agents-manager";
import { listAgents, toPublicAgent } from "@/features/agent-builder/lib/agent-store";
import { listOwnedThreads } from "@/features/agent-builder/lib/chat-threads";
import { listAiProfiles } from "@/features/ai/actions/profiles";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function AgentSetupPage() {
  const identity = await validateIdentity();
  const isAdmin = identity.groups?.includes("admin") ?? false;

  const agentConfigs = await listAgents();
  const agents = agentConfigs.map(toPublicAgent);
  const profileResult = await listAiProfiles();
  const profiles = profileResult.ok ? profileResult.data.profiles : [];
  const models = profileResult.ok
    ? { profiles, defaultId: profileResult.data.defaultId, sharedConfigured: profileResult.data.sharedConfigured }
    : { profiles: [], defaultId: null, sharedConfigured: false };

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

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Bot}
        title="Agent Setup"
        description="Create agents with their own instructions and model, then chat with them on the Chat page."
      />

      <AgentsManager agents={agents} models={models} activity={activity} canViewTraces={isAdmin} />
    </div>
  );
}
