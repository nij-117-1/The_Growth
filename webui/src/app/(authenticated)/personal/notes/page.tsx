import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NotesApp } from "@/features/notes/components/NotesApp";
import { importBrainDump } from "@/features/notes/lib/brain-dump-import";
import { currentNotesRoot } from "@/features/notes/lib/notes-root";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const metadata: Metadata = {
  title: "Notes",
  description: "Write it down now, find it again later: private Markdown notes with search, links and to-dos.",
};

export default async function NotesRoutePage() {
  const { username } = await validateIdentity();
  // Old Brain Dump notes are copied in before the list loads. A failure is retried on the next visit.
  let importFailed = false;
  try {
    importFailed = (await importBrainDump(username, await currentNotesRoot())).failed > 0;
  } catch (error) {
    console.error("Brain Dump import failed.", error);
    importFailed = true;
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-3">
      <SetPageTitle title="Notes" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Notes</h1>
        <p className="text-sm text-muted-foreground">
          Write it down now, find it again later. Private to your account, and shared across all your skills.
        </p>
      </header>
      {importFailed ? (
        <p role="status" className="text-sm text-muted-foreground">
          Some older Brain Dump notes are not here yet. They are safe, and will be tried again when you reload.
        </p>
      ) : null}
      <NotesApp owner={username} />
    </div>
  );
}
