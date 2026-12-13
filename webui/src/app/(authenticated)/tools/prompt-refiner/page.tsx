import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PromptRefinerPage } from "@/features/tools/prompt-refiner/components/PromptRefinerPage";

export const metadata: Metadata = {
  title: "Prompt Refiner | Tools",
  description: "Turn a rough prompt into a clearer, more specific one an AI model can follow reliably.",
};

export default function PromptRefinerRoutePage() {
  return (
    <>
      <SetPageTitle title="Prompt Refiner" />
      <PromptRefinerPage />
    </>
  );
}
