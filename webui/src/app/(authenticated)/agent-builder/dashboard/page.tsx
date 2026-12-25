// src/app/(authenticated)/agent-builder/dashboard/page.tsx
/** The noticeboard the user and their agents share: topics and notes. */
import { LayoutDashboard } from "lucide-react";
import { loadDashboard, loadSharedFile } from "@/features/agent-builder/actions/memory-actions";
import { AgentDashboard } from "@/features/agent-builder/components/memory/agent-dashboard";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";

export const dynamic = "force-dynamic";

export default async function AgentDashboardPage() {
  const [items, dashboard, notes] = await Promise.all([loadDashboard(), loadSharedFile("dashboard.md"), loadSharedFile("notes.md")]);

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={LayoutDashboard}
        title="Agent noticeboard"
        description="Topics worth following up, from you and your agents. Check agent suggestions before you act on them."
      />
      <AgentDashboard items={items} dashboard={dashboard} notes={notes} />
    </div>
  );
}
