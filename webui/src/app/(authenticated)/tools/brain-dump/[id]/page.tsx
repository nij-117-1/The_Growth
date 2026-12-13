import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NoteEditor } from "@/features/tools/brain-dump/components/NoteEditor";

export const metadata: Metadata = {
  title: "Edit note | Brain Dump & Notes | Tools",
  description: "Edit, pin, or delete a saved note.",
};

interface BrainDumpNotePageProps {
  params: Promise<{ id: string }>;
}

export default async function BrainDumpNoteRoutePage({ params }: BrainDumpNotePageProps) {
  const { id } = await params;
  return (
    <>
      <SetPageTitle title="Edit note" />
      <NoteEditor id={id} />
    </>
  );
}
