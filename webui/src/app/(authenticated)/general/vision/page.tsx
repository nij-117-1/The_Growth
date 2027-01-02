import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MarkdownFrame } from "@/features/general/markdown/components/MarkdownFrame";
import { VisionConverterPage } from "@/features/utilities/vision-converter/components/pages/VisionConverterPage";
import { loadSavedVision } from "@/features/utilities/vision-converter/lib/storage";

const DESCRIPTION =
  "Turn a screenshot, photo of a page, table or whiteboard into Markdown you can copy and edit.";

export const metadata: Metadata = {
  title: "From an image | Markdown",
  description: "Convert an uploaded image into well-structured Markdown.",
};

export const dynamic = "force-dynamic";

export default async function VisionConverterRoutePage() {
  const saved = await loadSavedVision();
  return (
    <>
      <SetPageTitle title="Markdown" />
      <MarkdownFrame mode="image" description={DESCRIPTION}>
        <VisionConverterPage initialMarkdown={saved.markdownOutput} />
      </MarkdownFrame>
    </>
  );
}
