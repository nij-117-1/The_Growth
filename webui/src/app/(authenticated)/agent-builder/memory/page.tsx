// src/app/(authenticated)/agent-builder/memory/page.tsx
/**
 * Memory page. Lists the agents and lets the signed-in user view and edit the
 * memory each agent keeps about them.
 */
import { Brain } from "lucide-react";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";
import { AgentMemoryManager } from "@/features/agent-builder/components/memory/agent-memory-manager";
import { listAgents } from "@/features/agent-builder/lib/agent-store";

export const dynamic = "force-dynamic";

export default async function AgentMemoryPage() {
  const agents = (await listAgents()).map(({ id, name, description, memoryEnabled }) => ({
    id,
    name,
    description,
    memoryEnabled,
  }));

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={Brain}
        title="Agent Memory"
        description="See and edit what each agent remembers about you. Agents with memory off don't keep anything."
      />

      <AgentMemoryManager agents={agents} />
    </div>
  );
}
