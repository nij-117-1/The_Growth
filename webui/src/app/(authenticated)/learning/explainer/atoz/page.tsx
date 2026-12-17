import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { AtozToolPage } from "@/features/learning/explainer/components/pages/AtozToolPage";

export const metadata: Metadata = {
  title: "A-to-Z Tutorial | Explainer",
  description: "Generate a high-depth tutorial covering a topic from A to Z.",
};

export default function AtozRoutePage() {
  return (
    <>
      <SetPageTitle title="A-to-Z Tutorial" />
      <AtozToolPage />
    </>
  );
}
