import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { MarkdownViewerPage } from "@/features/utilities/markdown-viewer/components/pages/MarkdownViewerPage";

export const metadata: Metadata = {
  title: "Markdown Viewer | Tools",
  description: "Edit Markdown and instantly preview the rendered output.",
};

export default async function MarkdownViewerRoutePage() {
  // The owner comes from the server session. It only scopes the browser copy of the document.
  const identity = await getCurrentIdentity();
  return (
    <>
      <SetPageTitle title="Markdown Viewer" />
      <MarkdownViewerPage owner={identity.username} />
    </>
  );
}
