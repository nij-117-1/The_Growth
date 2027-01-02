// src/app/(authenticated)/agent-builder/setup/page.tsx
/**
 * My agents: the Agent Builder home. Lists the user's own and shared agents and leads to the editors.
 * Each card also shows the signed-in user's last chat with the agent
 * and whether its model profile has changed since the agent was saved.
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bot } from "lucide-react";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";
import { AgentsManager, type AgentActivity } from "@/features/agent-builder/components/agents-manager";
import { importPersonas } from "@/features/agent-builder/lib/personal-import";
import { personalState } from "@/features/agent-builder/lib/personal-store";
import { listAgents, toPublicAgent } from "@/features/agent-builder/lib/agent-store";
import { listOwnedThreads } from "@/features/agent-builder/lib/chat-threads";
import { loadModelChoices } from "@/features/agent-builder/lib/editor-data";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { hasAdminRole } from "@/features/auth/lib/policy";

export const dynamic = "force-dynamic";

export default async function AgentSetupPage({ searchParams }: { searchParams: Promise<{ edit?: string; view?: string }> }) {
  const identity = await validateIdentity();
  const { edit, view } = await searchParams;
  await importPersonas(identity.username);
  const personal = await personalState(identity.username);
  // Older links open the editor this way.
  if (personal.agents.some((agent) => agent.id === edit)) redirect(`/agent-builder/setup/${edit}`);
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
  // The last chat for each of the user's own agents, so their cards show progress like shared ones do.
  const personalChats = Object.fromEntries(
    await Promise.all(
      personal.agents.map(async (agent): Promise<[string, string | null]> => {
        const threads = await listOwnedThreads(agent.id, identity.username);
        return [agent.id, threads[0]?.updatedAt ?? null];
      }),
    ),
  );

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={Bot}
        title={isAdmin ? "My agents" : "Agents"}
        description={
          isAdmin
            ? "An agent is an AI assistant you set up once for a job. Keep it to yourself or share it with everyone."
            : "AI assistants set up for particular jobs. Make your own, or chat with a shared one."
        }
      />

      <AgentsManager
        key={view ?? ""}
        view={typeof view === "string" ? view : undefined}
        agents={agents}
        activity={activity}
        personalChats={personalChats}
        isAdmin={isAdmin}
        personal={personal.agents}
        defaultAgentId={personal.defaultAgentId}
      />

      <p className="mt-8 text-sm text-muted-foreground">
        Ready-made agents for common jobs are on their own page:{" "}
        <Link className="underline underline-offset-4" href="/agent-builder/prebuilt">
          Prebuilt agents
        </Link>
        .
      </p>
    </div>
  );
}
