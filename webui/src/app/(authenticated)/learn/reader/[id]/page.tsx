import { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReaderView } from "@/features/reader/components/ReaderView";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import { getDocument } from "@/features/reader/lib/store";

export const metadata: Metadata = { title: "Margin" };

export default async function ReaderDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const found = await getDocument((await params).id);
  if (!found) notFound();
  // A document from another subject is not shown under this one.
  const { username } = await validateIdentity();
  if (!inMasterSubjectScope(found.doc, await getMasterSubjectScope(username))) notFound();
  return <ReaderView key={found.doc.id} doc={found.doc} initialMarks={found.marks} />;
}
