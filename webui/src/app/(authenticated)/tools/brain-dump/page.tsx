import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { NotesPage } from "@/features/tools/brain-dump/components/NotesPage";

export const metadata: Metadata = {
  title: "Brain Dump & Notes | Tools",
  description: "Get everything on your mind into one box, then search, tag with #hashtags, pin, and edit your notes.",
};

export default async function BrainDumpRoutePage() {
  // The owner comes from the server session. It only scopes the local draft key.
  const identity = await getCurrentIdentity();
  return (
    <>
      <SetPageTitle title="Brain Dump & Notes" />
      <NotesPage owner={identity.username} />
    </>
  );
}
