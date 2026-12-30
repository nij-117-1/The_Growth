import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LibraryView } from "@/features/reader/components/LibraryView";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { listDocuments, MAX_PDF_BYTES } from "@/features/reader/lib/store";
import { docsInSubject } from "./subject-scope";

export const metadata: Metadata = {
  title: "Margin",
  description: "Read PDFs on any device, mark them up, and write in the margin.",
};

export default async function ReaderLibraryPage() {
  const { username } = await validateIdentity();
  const scope = await getMasterSubjectScope(username);
  const docs = docsInSubject(await listDocuments(), scope);
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <SetPageTitle title="Margin" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Margin</h1>
        <p className="text-sm text-muted-foreground">Read, mark up, and pick up where you left off.</p>
      </header>
      <LibraryView docs={docs} maxBytes={MAX_PDF_BYTES} canAdd={scope.activeId !== null} />
    </div>
  );
}
