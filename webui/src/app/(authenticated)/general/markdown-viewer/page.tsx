import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { MarkdownFrame } from "@/features/general/markdown/components/MarkdownFrame";
import { MarkdownViewerPage } from "@/features/utilities/markdown-viewer/components/pages/MarkdownViewerPage";

const DESCRIPTION = "Write Markdown and see the rendered result next to it. Your document stays in this browser.";

export const metadata: Metadata = {
  title: "Write and preview | Markdown",
  description: "Write Markdown and instantly preview the rendered output.",
};

export default async function MarkdownViewerRoutePage() {
  // The owner comes from the server session. It only scopes the browser copy of the document.
  const identity = await getCurrentIdentity();
  return (
    <>
      <SetPageTitle title="Markdown" />
      <MarkdownFrame mode="write" description={DESCRIPTION}>
        <MarkdownViewerPage owner={identity.username} />
      </MarkdownFrame>
    </>
  );
}
