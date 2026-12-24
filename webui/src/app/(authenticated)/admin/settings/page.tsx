import { Metadata } from "next";
import { requireAdminPage } from "@/features/identity/lib/auth-guard";
import { getSharedAiSettings, saveSharedAiSettings, clearSharedAiSettings } from "@/features/ai/actions/settings";
import { AnnouncementEditor } from "@/features/announcement/announcement-editor";
import { readAnnouncement } from "@/features/announcement/store";
import { AiSettingsForm } from "@/features/ai/components/ai-settings-form";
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

  return (
    <div className="space-y-6">
      <SetPageTitle title="System Settings" />
      <PageHeader icon={Settings} title="System Settings" description="What applies to everyone: the dashboard announcement and the shared AI model." />
      <div className="mx-auto grid max-w-2xl gap-4">
        <AnnouncementEditor initial={announcement?.markdown ?? ""} />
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
  );
}
