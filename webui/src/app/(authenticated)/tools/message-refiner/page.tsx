import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { MessageRefinerPage } from "@/features/tools/message-refiner/components/MessageRefinerPage";

export const metadata: Metadata = {
  title: "Message Refiner | Tools",
  description: "Rewrite a draft message for the right tone, audience, and goal, with a subject line for emails.",
};

export default async function MessageRefinerRoutePage() {
  // The owner comes from the server session. It only scopes the local draft key.
  const identity = await getCurrentIdentity();
  return (
    <>
      <SetPageTitle title="Message Refiner" />
      <MessageRefinerPage owner={identity.username} />
    </>
  );
}
