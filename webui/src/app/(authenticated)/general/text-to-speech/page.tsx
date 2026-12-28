import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TextToSpeechPage } from "@/features/utilities/text-to-speech/components/TextToSpeechPage";

export const metadata: Metadata = {
  title: "Text to Speech | Tools",
  description: "Type or paste text and hear it read aloud.",
};

export default function TextToSpeechRoutePage() {
  return (
    <>
      <SetPageTitle title="Text to Speech" />
      <TextToSpeechPage />
    </>
  );
}
