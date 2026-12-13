import { Metadata } from "next";
import { listAiProfiles } from "@/features/ai/actions/profiles";
import { ProfilesManager } from "@/features/ai/components/profiles-manager";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI Settings",
  description: "Create model profiles and choose a default.",
};

export default async function AiSettingsPage() {
  const result = await listAiProfiles();
  return (
    <>
      <SetPageTitle title="AI Settings" />
      <div className="mx-auto grid max-w-3xl gap-4">
        {result.ok ? (
          <ProfilesManager profiles={result.data.profiles} sharedConfigured={result.data.sharedConfigured} />
        ) : (
          <p className="text-destructive">{result.error}</p>
        )}
      </div>
    </>
  );
}
