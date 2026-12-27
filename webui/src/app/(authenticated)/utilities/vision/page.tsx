import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { VisionConverterPage } from "@/features/utilities/vision-converter/components/pages/VisionConverterPage";
import { loadSavedVision } from "@/features/utilities/vision-converter/lib/storage";

export const metadata: Metadata = {
  title: "Vision Converter | Tools",
  description: "Convert an uploaded image into high-quality, well-structured Markdown.",
};

export const dynamic = "force-dynamic";

export default async function VisionConverterRoutePage() {
  const saved = await loadSavedVision();
  return (
    <>
      <SetPageTitle title="Vision Converter" />
      <VisionConverterPage initialMarkdown={saved.markdownOutput} />
    </>
  );
}
