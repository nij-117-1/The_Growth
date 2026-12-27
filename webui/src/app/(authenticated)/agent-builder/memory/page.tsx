// src/app/(authenticated)/agent-builder/memory/page.tsx
/**
 * Memory page. Lists the built-in and saved agents and lets the signed-in user
 * switch what each may use, and view and edit the memory it keeps about them.
 */
import { Brain } from "lucide-react";
import { listMemoryAgents } from "@/features/agent-builder/actions/memory-actions";
import { AgentMemoryManager } from "@/features/agent-builder/components/memory/agent-memory-manager";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";

export const dynamic = "force-dynamic";

export default async function AgentMemoryPage({ searchParams }: { searchParams: Promise<{ agent?: string | string[] }> }) {
  const { username } = await validateIdentity();
  const [agents, { agent }, { subject }] = await Promise.all([listMemoryAgents(), searchParams, getMasterSubjectScope(username)]);

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={Brain}
        title="Agent Memory"
        description={
          subject
            ? `What each agent remembers about you in ${subject.name}. Switch skill to see another. The profile and switches apply to all skills.`
            : "See and edit what each agent remembers about you, and choose what it may use."
        }
      />

      <AgentMemoryManager key={subject?.id ?? "none"} agents={agents} initialAgentId={typeof agent === "string" ? agent : undefined} />
    </div>
  );
}
