import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { NewNotePage } from "@/features/tools/brain-dump/components/NewNotePage";

export const metadata: Metadata = {
  title: "New note | Brain Dump & Notes | Tools",
  description: "Write down what is on your mind and save it as a note.",
};

export default async function NewBrainDumpRoutePage() {
  // The owner comes from the server session. It only scopes the local draft key.
  const identity = await getCurrentIdentity();
  return (
    <>
      <SetPageTitle title="New note" />
      <NewNotePage owner={identity.username} />
    </>
  );
}
