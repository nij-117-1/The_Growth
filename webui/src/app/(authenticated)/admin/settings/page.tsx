// Adopted design (design-lab, 2026-12-30). Differs on purpose: a "Live now" summary of the dashboard announcement and the shared AI model sits above the forms, and the two forms sit side by side on desktop, so the admin sees what is in effect before changing it.
import { Metadata } from "next";
import { requireAdminPage } from "@/features/identity/lib/auth-guard";
import { getSharedAiSettings, saveSharedAiSettings, clearSharedAiSettings } from "@/features/ai/actions/settings";
import { AnnouncementEditor } from "@/features/announcement/announcement-editor";
import { readAnnouncement } from "@/features/announcement/store";
import { AiSettingsForm } from "@/features/ai/components/ai-settings-form";
import { StatusList } from "@/features/admin-console/status-list";
import { announcementStatus, sharedKeyStatus, type StatusItem } from "@/features/admin-console/status";
import { Settings } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "System Settings | Admin",
  description: "Workspace announcement and shared AI settings.",
};

export default async function AdminSettingsPage() {
  await requireAdminPage();
  const [shared, announcement] = await Promise.all([getSharedAiSettings(), readAnnouncement()]);

  const liveNow: StatusItem[] = [
    { ...announcementStatus(announcement), action: { label: "Edit announcement", href: "#announcement-section" } },
    shared.ok
      ? { ...sharedKeyStatus(shared.data), action: { label: "Edit shared AI key", href: "#shared-ai" } }
      : { label: "Shared AI model", value: "Could not load", detail: shared.error, tone: "attention" },
  ];

  return (
    <div className="space-y-6">
      <SetPageTitle title="System Settings" />
      <PageHeader icon={Settings} title="System Settings" description="What applies to everyone: the dashboard announcement and the shared AI model." />
      <div className="grid max-w-5xl gap-6">
        <StatusList label="Live now" items={liveNow} />
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <div id="announcement-section" className="scroll-mt-6">
            <AnnouncementEditor initial={announcement?.markdown ?? ""} />
          </div>
          <div id="shared-ai" className="scroll-mt-6">
            {shared.ok ? (
              <AiSettingsForm
                scope="shared"
                initial={shared.data}
                onSave={saveSharedAiSettings}
                onClear={clearSharedAiSettings}
              />
            ) : (
              <p role="alert" className="text-destructive">{shared.error}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
