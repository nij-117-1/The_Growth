// src/app/(authenticated)/agent-builder/a2a/page.tsx
/**
 * Remote (A2A) agents page. Add remote agents by address, see their cards and skills,
 * and open a chat with them. Their replies come back through the chat page.
 */
import { Network } from "lucide-react";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";
import { A2AAgentsManager } from "@/features/agent-builder/components/a2a/a2a-agents-manager";
import { listA2AAgents } from "@/features/agent-builder/lib/a2a-agent-store";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function A2AAgentsPage() {
  const [agents, identity] = await Promise.all([listA2AAgents(), validateIdentity()]);

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={Network}
        title="Remote agents"
        description="Connect agents that run elsewhere over the A2A protocol, then chat with them like any other agent."
      />

      <A2AAgentsManager agents={agents} canManage={hasAdminRole(identity.groups)} />
    </div>
  );
}
