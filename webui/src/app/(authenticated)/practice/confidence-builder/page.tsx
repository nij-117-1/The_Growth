import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ConfidenceBuilderPage } from "@/features/practice/confidence-builder/components/ConfidenceBuilderPage";

export const metadata: Metadata = {
  title: "Confidence Builder | Practice",
  description: "Take small, real-world steps to feel more confident. Rate your confidence before and after each task.",
};

export default function ConfidenceBuilderRoutePage() {
  return (
    <>
      <SetPageTitle title="Confidence Builder" />
      <ConfidenceBuilderPage />
    </>
  );
}
