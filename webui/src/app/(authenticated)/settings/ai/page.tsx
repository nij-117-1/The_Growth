import { Metadata } from "next";
import { listAiProfiles } from "@/features/ai/actions/profiles";
import { getSpeechSettings } from "@/features/ai/actions/speech";
import { ProfilesManager } from "@/features/ai/components/profiles-manager";
import { SpeechSettings } from "@/features/ai/components/speech-settings";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI Settings",
  description: "Create light and complex model profiles, choose a default for each, and set the speech endpoints.",
};

export default async function AiSettingsPage() {
  const [profiles, speech] = await Promise.all([listAiProfiles(), getSpeechSettings()]);
  return (
    <>
      <SetPageTitle title="AI Settings" />
      <div className="mx-auto grid max-w-3xl gap-8">
        <header className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">AI Settings</h1>
          <p className="text-sm text-muted-foreground">Create light and complex model profiles, choose a default for each, and set the speech endpoints.</p>
        </header>
        <section className="grid gap-4" aria-labelledby="model-profiles-heading">
          <h2 id="model-profiles-heading" className="text-lg font-semibold">Model profiles</h2>
          {profiles.ok ? (
            <ProfilesManager
              profiles={profiles.data.profiles}
              defaults={profiles.data.defaults}
              sharedConfigured={profiles.data.sharedConfigured}
            />
          ) : (
            <p role="alert" className="text-sm text-destructive">{profiles.error}</p>
          )}
        </section>
        <section className="grid gap-4" aria-labelledby="speech-heading">
          <h2 id="speech-heading" className="text-lg font-semibold">Speech</h2>
          {speech.ok ? <SpeechSettings settings={speech.data} /> : <p role="alert" className="text-sm text-destructive">{speech.error}</p>}
        </section>
      </div>
    </>
  );
}
