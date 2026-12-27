import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ConfidenceCreatePage } from "@/features/practice/confidence-builder/components/ConfidenceCreatePage";

export const metadata: Metadata = {
  title: "New task set | Confidence Builder | Practice",
  description: "Choose an area to feel more confident in, and get small tasks to try.",
};

export default function NewConfidenceBuilderRoutePage() {
  return (
    <>
      <SetPageTitle title="New task set" />
      <ConfidenceCreatePage />
    </>
  );
}
