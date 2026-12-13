import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NotesPage } from "@/features/tools/brain-dump/components/NotesPage";

export const metadata: Metadata = {
  title: "Brain Dump & Notes | Tools",
  description: "Get everything on your mind into one box, then search, tag with #hashtags, pin, and edit your notes.",
};

export default function BrainDumpRoutePage() {
  return (
    <>
      <SetPageTitle title="Brain Dump & Notes" />
      <NotesPage />
    </>
  );
}
