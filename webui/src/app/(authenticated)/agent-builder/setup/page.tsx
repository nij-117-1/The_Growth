// src/app/(authenticated)/agent-builder/setup/page.tsx
/**
 * Agent setup page. Lists saved agents and lets the user create, edit, and
 * delete them. The chat page reads the same list.
 */
import { Bot } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { AgentsManager } from "@/features/agent-builder/components/agents-manager";
import { listAgents, toPublicAgent } from "@/features/agent-builder/lib/agent-store";
import { listAiProfiles } from "@/features/ai/actions/profiles";

export const dynamic = "force-dynamic";

export default async function AgentSetupPage() {
  const agents = (await listAgents()).map(toPublicAgent);
  const profileResult = await listAiProfiles();
  const models = profileResult.ok
    ? { profiles: profileResult.data.profiles, defaultId: profileResult.data.defaultId, sharedConfigured: profileResult.data.sharedConfigured }
    : { profiles: [], defaultId: null, sharedConfigured: false };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Bot}
        title="Agent Setup"
        description="Create agents with their own instructions and model, then use them on the chat page."
      />

      <AgentsManager agents={agents} models={models} />
    </div>
  );
}
