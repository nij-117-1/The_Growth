import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PromptGeneratorPage } from "@/features/tools/prompt-generator/components/pages/PromptGeneratorPage";

export const metadata: Metadata = {
  title: "Prompt Generator | Tools",
  description: "Describe the job you want an AI to do and get a system prompt you can paste in.",
};

export default function PromptGeneratorRoutePage() {
  return (
    <>
      <SetPageTitle title="Prompt Generator" />
      <PromptGeneratorPage />
    </>
  );
}
