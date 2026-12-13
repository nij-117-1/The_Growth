import { Metadata } from "next";
import { getSharedAiSettings, saveSharedAiSettings, clearSharedAiSettings } from "@/features/ai/actions/settings";
import { AiSettingsForm } from "@/features/ai/components/ai-settings-form";
import { Settings } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "System Settings | Admin",
  description: "Configure application preferences and system settings.",
};

export default async function AdminSettingsPage() {
  const shared = await getSharedAiSettings();

  return (
    <div className="space-y-6">
      <SetPageTitle title="System Settings" />
      <PageHeader icon={Settings} title="System Settings" description="Shared AI model and key used when a user has not set their own." />
      <div className="mx-auto grid max-w-2xl gap-4">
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
