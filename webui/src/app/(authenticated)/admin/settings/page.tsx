import { Metadata } from "next";
import { getSharedAiSettings, saveSharedAiSettings, clearSharedAiSettings } from "@/features/ai/actions/settings";
import { AiSettingsForm } from "@/features/ai/components/ai-settings-form";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "System Settings | Admin",
  description: "Configure application preferences and system settings.",
};

export default async function AdminSettingsPage() {
  const shared = await getSharedAiSettings();

  return (
    <>
      <SetPageTitle title="System Settings" />
      <div className="mx-auto grid max-w-2xl gap-4">
        {shared.ok ? (
          <AiSettingsForm
            scope="shared"
            initial={shared.data}
            onSave={saveSharedAiSettings}
            onClear={clearSharedAiSettings}
          />
        ) : (
          <p className="text-destructive">{shared.error}</p>
        )}
      </div>
    </>
  );
}
