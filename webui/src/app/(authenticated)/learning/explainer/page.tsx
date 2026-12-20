import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ExplainerHubPage } from "@/features/learning/explainer/components/pages/ExplainerHubPage";

export const metadata: Metadata = {
  title: "Explain | Learning",
  description: "Quick, simple, deep, and Socratic explanations of any topic, in one place.",
};

export default function ExplainerPage() {
  return (
    <>
      <SetPageTitle title="Explain" />
      <Suspense fallback={null}>
        <ExplainerHubPage />
      </Suspense>
    </>
  );
}
