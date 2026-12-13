import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NewNotePage } from "@/features/tools/brain-dump/components/NewNotePage";

export const metadata: Metadata = {
  title: "New note | Brain Dump & Notes | Tools",
  description: "Write down what is on your mind and save it as a note.",
};

export default function NewBrainDumpRoutePage() {
  return (
    <>
      <SetPageTitle title="New note" />
      <NewNotePage />
    </>
  );
}
