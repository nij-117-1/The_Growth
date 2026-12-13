import { Metadata } from "next";
import { getMyAiSettings, saveMyAiSettings, clearMyAiSettings } from "@/features/ai/actions/settings";
import { AiSettingsForm } from "@/features/ai/components/ai-settings-form";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI Settings",
  description: "Add your own model and API key.",
};

export default async function AiSettingsPage() {
  const result = await getMyAiSettings();
  if (!result.ok) {
    return (
      <>
        <SetPageTitle title="AI Settings" />
        <p className="text-destructive">{result.error}</p>
      </>
    );
  }

  const { settings, status } = result.data;
  return (
    <>
      <SetPageTitle title="AI Settings" />
      <div className="mx-auto grid max-w-2xl gap-4">
        <p className="text-sm text-muted-foreground">
          {status.configured
            ? status.source === "user"
              ? "AI features are using your key."
              : "AI features are using the shared key set by an admin."
            : "AI features are not configured yet. Add a model and key below."}
        </p>
        <AiSettingsForm
          scope="user"
          initial={settings}
          onSave={saveMyAiSettings}
          onClear={clearMyAiSettings}
        />
      </div>
    </>
  );
}
