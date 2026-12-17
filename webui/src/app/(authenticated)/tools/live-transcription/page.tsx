import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getSpeechSettings } from "@/features/ai/actions/speech";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { listSessions } from "@/features/tools/live-transcription/lib/store";
import { LiveTranscriptionApp } from "@/features/tools/live-transcription/components/LiveTranscriptionApp";

export const metadata: Metadata = {
  title: "Live Transcription | Tools",
  description: "Record speech, see it transcribed as you talk, and turn the session into notes.",
};

export const dynamic = "force-dynamic";

export default async function LiveTranscriptionPage() {
  const { username } = await getCurrentIdentity();
  const [sessions, settings] = await Promise.all([listSessions(username), getSpeechSettings()]);

  const transcription = settings.ok ? settings.data.transcription : null;
  const transcriptionReady = Boolean(transcription?.configured);
  const setupHint = transcriptionReady
    ? null
    : "Transcription needs a base URL, model and API key. Set them in AI Settings.";

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <SetPageTitle title="Live Transcription" />

      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Live Transcription</h1>
        <p className="max-w-2xl text-muted-foreground">
          Record a lecture, meeting, or your own thinking. Speech appears as you talk, the language is detected
          automatically, and each session can become structured notes.
        </p>
      </header>

      <LiveTranscriptionApp initialSessions={sessions} transcriptionReady={transcriptionReady} setupHint={setupHint} />
    </div>
  );
}
