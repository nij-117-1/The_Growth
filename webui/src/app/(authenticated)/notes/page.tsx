import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NotesApp } from "@/features/notes/components/NotesApp";

export const metadata: Metadata = {
  title: "Notes",
  description: "Write it down now, find it again later: private Markdown notes with search, links and to-dos.",
};

export default function NotesRoutePage() {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-3">
      <SetPageTitle title="Notes" />
      <header className="flex flex-wrap items-baseline gap-x-3">
        <h1 className="text-2xl font-bold tracking-tight">Notes</h1>
        <p className="text-sm text-muted-foreground max-sm:hidden">Write it down now, find it again later.</p>
      </header>
      <NotesApp />
    </div>
  );
}
