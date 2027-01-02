import { Metadata } from "next";
import { Info } from "lucide-react";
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
        <div className="flex items-center gap-1">
          <h1 className="text-2xl font-bold tracking-tight">Margin</h1>
          <details className="relative">
            <summary
              aria-label="About Margin"
              className="inline-flex size-11 cursor-pointer list-none items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:size-9 [&::-webkit-details-marker]:hidden"
            >
              <Info className="size-4" aria-hidden />
            </summary>
            <p className="absolute top-full left-0 z-10 mt-1 w-72 max-w-[calc(100vw-2rem)] rounded-md border border-border bg-popover p-3 text-sm text-popover-foreground shadow-md">
              Read, mark up, and pick up where you left off.
            </p>
          </details>
        </div>
      </header>
      <LibraryView docs={docs} maxBytes={MAX_PDF_BYTES} canAdd={scope.activeId !== null} />
    </div>
  );
}
