import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { AiDetectorPage } from "@/features/utilities/ai-detector/components/pages/AiDetectorPage";

export const metadata: Metadata = {
  title: "AI Detector | Tools",
  description:
    "Estimate how AI-written a text reads, see why, and rewrite it in a natural voice.",
};

export default function AiDetectorRoutePage() {
  return (
    <>
      <SetPageTitle title="AI Detector" />
      <AiDetectorPage />
    </>
  );
}
