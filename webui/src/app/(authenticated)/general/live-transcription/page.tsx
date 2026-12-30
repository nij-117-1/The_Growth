import { Metadata } from "next";
import { Mic } from "lucide-react";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PageHeader } from "@/features/common/components/page-header";
import { getSpeechSettings } from "@/features/ai/actions/speech";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { listSessions } from "@/features/utilities/live-transcription/lib/store";
import { LiveTranscriptionApp } from "@/features/utilities/live-transcription/components/LiveTranscriptionApp";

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

      <PageHeader
        icon={Mic}
        title="Live Transcription"
        description="Record a lecture, meeting or your own thinking. Read it as it arrives, then turn it into notes."
      />

      <LiveTranscriptionApp initialSessions={sessions} transcriptionReady={transcriptionReady} setupHint={setupHint} />
    </div>
  );
}
