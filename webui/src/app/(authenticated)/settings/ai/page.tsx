// Adopted design (design-lab, 2026-12-30). Differs on purpose: a setup line above the profiles says what is missing or which
// defaults are in use; speech is a collapsed section with its own status, opened by itself when configured; the settings
// tabs carry a "needs setup" mark. Profile and speech forms are shared components and are unchanged.
import { Metadata } from "next";
import { listAiProfiles } from "@/features/ai/actions/profiles";
import { getSpeechSettings } from "@/features/ai/actions/speech";
import { ProfilesManager } from "@/features/ai/components/profiles-manager";
import { SpeechSettings } from "@/features/ai/components/speech-settings";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { aiSetup, aiSetupMessage } from "@/features/settings/lib/setup-status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI Settings",
  description: "Create light and complex model profiles, choose a default for each, and set the speech endpoints.",
};

export default async function AiSettingsPage() {
  const [profiles, speech] = await Promise.all([listAiProfiles(), getSpeechSettings()]);
  const setup = profiles.ok ? aiSetup(profiles.data.profiles, profiles.data.defaults) : null;
  const speechConfigured = speech.ok && (speech.data.tts.configured || speech.data.transcription.configured);

  return (
    <>
      <SetPageTitle title="AI Settings" />
      <div className="mx-auto grid max-w-3xl gap-8">
        <header className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">AI Settings</h1>
          <p className="text-sm text-muted-foreground">Create light and complex model profiles, choose a default for each, and set the speech endpoints.</p>
        </header>

        <div className="grid gap-2 rounded-xl border border-border bg-card p-4 text-sm">
          <p className="font-medium">{setup ? aiSetupMessage(setup) : "Could not check your model setup. Try again in a moment."}</p>
          <p className="text-muted-foreground">
            Text you send to an AI feature goes to the endpoint of the profile that feature uses. API keys are stored encrypted
            on the server and are never shown again.
          </p>
        </div>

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

        <details className="group" open={speechConfigured || undefined}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            <span className="grid">
              <h2 id="speech-heading" className="text-lg font-semibold">Speech</h2>
              <span className="text-sm text-muted-foreground">
                {speech.ok
                  ? speechConfigured
                    ? "Configured for text to speech or transcription."
                    : "Not set. Uses your default profile."
                  : "Could not load speech settings."}
              </span>
            </span>
            <span aria-hidden="true" className="text-sm text-muted-foreground group-open:hidden">Show</span>
            <span aria-hidden="true" className="hidden text-sm text-muted-foreground group-open:inline">Hide</span>
          </summary>
          <div className="mt-2">
            {speech.ok ? <SpeechSettings settings={speech.data} /> : <p role="alert" className="text-sm text-destructive">{speech.error}</p>}
          </div>
        </details>
      </div>
    </>
  );
}
