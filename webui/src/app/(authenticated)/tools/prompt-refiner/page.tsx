import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { PromptRefinerPage } from "@/features/tools/prompt-refiner/components/PromptRefinerPage";

export const metadata: Metadata = {
  title: "Prompt Refiner | Tools",
  description: "Turn a rough prompt into a clearer, more specific one an AI model can follow reliably.",
};

export default async function PromptRefinerRoutePage() {
  // The owner comes from the server session. It only scopes the local draft key.
  const identity = await getCurrentIdentity();
  return (
    <>
      <SetPageTitle title="Prompt Refiner" />
      <PromptRefinerPage owner={identity.username} />
    </>
  );
}
