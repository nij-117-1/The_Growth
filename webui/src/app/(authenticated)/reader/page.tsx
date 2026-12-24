import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LibraryView } from "@/features/reader/components/LibraryView";
import { listDocuments, MAX_PDF_BYTES } from "@/features/reader/lib/store";

export const metadata: Metadata = {
  title: "Margin",
  description: "Read PDFs on any device, mark them up, and write in the margin.",
};

export default async function ReaderLibraryPage() {
  const docs = await listDocuments();
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <SetPageTitle title="Margin" />
      <header className="flex flex-wrap items-baseline gap-x-3">
        <h1 className="text-2xl font-bold tracking-tight">Margin</h1>
        <p className="text-sm text-muted-foreground max-sm:hidden">Read, mark up, and pick up where you left off.</p>
      </header>
      <LibraryView docs={docs} maxBytes={MAX_PDF_BYTES} />
    </div>
  );
}
