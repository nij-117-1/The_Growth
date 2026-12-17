import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NotesApp } from "@/features/notes/components/NotesApp";

export const metadata: Metadata = {
  title: "Notes",
  description: "Write Markdown notes with live preview, folders, wikilinks, backlinks and tags.",
};

export default function NotesRoutePage() {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4">
      <SetPageTitle title="Notes" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Notes</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Markdown files stored in your notes folder. Organise them in folders, link them with [[wikilinks]], and tag them with #tags.
        </p>
      </header>
      <NotesApp />
    </div>
  );
}
