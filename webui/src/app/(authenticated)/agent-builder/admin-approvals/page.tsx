// src/app/(authenticated)/agent-builder/admin-approvals/page.tsx
/**
 * Admin Approvals page. Lists tool calls that paused for an admin decision.
 * Only members of the admin group can review them.
 */
import { ShieldCheck } from "lucide-react";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";
import { AdminApprovalsPanel } from "@/features/agent-builder/components/admin-approvals/admin-approvals-panel";
import { listAdminApprovals } from "@/features/agent-builder/actions/admin-approval-actions";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function AdminApprovalsPage() {
  const identity = await validateIdentity();
  const isAdmin = identity.groups?.includes("admin") ?? false;
  const requests = isAdmin ? await listAdminApprovals() : [];

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={ShieldCheck}
        title="Admin Approvals"
        description="Review tool calls that agents paused for an administrator. An agent resumes after you decide."
      />

      <AdminApprovalsPanel requests={requests} isAdmin={isAdmin} />
    </div>
  );
}
