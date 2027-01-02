import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TextToSpeechPage } from "@/features/utilities/text-to-speech/components/TextToSpeechPage";
import { SpeechFrame } from "@/features/general/speech/components/SpeechFrame";

const DESCRIPTION = "Type or paste text and hear it read aloud.";

export const metadata: Metadata = {
  title: "Text to speech | Speech",
  description: DESCRIPTION,
};

export default function TextToSpeechRoutePage() {
  return (
    <>
      <SetPageTitle title="Speech" />
      <SpeechFrame mode="to-speech" description={DESCRIPTION}>
        <TextToSpeechPage />
      </SpeechFrame>
    </>
  );
}
