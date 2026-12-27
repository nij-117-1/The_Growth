import { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReaderView } from "@/features/reader/components/ReaderView";
import { getDocument } from "@/features/reader/lib/store";

export const metadata: Metadata = { title: "Margin" };

export default async function ReaderDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const found = await getDocument((await params).id);
  if (!found) notFound();
  return <ReaderView key={found.doc.id} doc={found.doc} initialMarks={found.marks} />;
}
