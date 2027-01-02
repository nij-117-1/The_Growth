import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getSpeechSettings } from "@/features/ai/actions/speech";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { listSessions } from "@/features/utilities/live-transcription/lib/store";
import { LiveTranscriptionApp } from "@/features/utilities/live-transcription/components/LiveTranscriptionApp";
import { SpeechFrame } from "@/features/general/speech/components/SpeechFrame";

const DESCRIPTION = "Record a lecture, meeting or your own thinking. Read it as it arrives, then turn it into notes.";

export const metadata: Metadata = {
  title: "Speech to text | Speech",
  description: DESCRIPTION,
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
    <>
      <SetPageTitle title="Speech" />
      <SpeechFrame mode="to-text" description={DESCRIPTION}>
        <LiveTranscriptionApp initialSessions={sessions} transcriptionReady={transcriptionReady} setupHint={setupHint} />
      </SpeechFrame>
    </>
  );
}
