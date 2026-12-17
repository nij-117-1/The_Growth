import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { FeynmanToolPage } from "@/features/learning/explainer/components/pages/FeynmanToolPage";

export const metadata: Metadata = {
  title: "Feynman Explainer | Explainer",
  description: "Simplify jargon-heavy concepts with child-friendly metaphors and analogies.",
};

export default function FeynmanRoutePage() {
  return (
    <>
      <SetPageTitle title="Feynman Explainer" />
      <FeynmanToolPage />
    </>
  );
}
