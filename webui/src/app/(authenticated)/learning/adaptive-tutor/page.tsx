import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { AdaptiveTutorPage } from "@/features/learning/tutor/components/pages/AdaptiveTutorPage";

export const metadata: Metadata = {
  title: "Adaptive Tutor | Learning",
  description: "Explanations adapted to your level, learning style, and current scenario, plus your saved prompt templates.",
};

export default function AdaptiveTutorRoutePage() {
  return (
    <>
      <SetPageTitle title="Adaptive Tutor" />
      <Suspense fallback={null}>
        <AdaptiveTutorPage />
      </Suspense>
    </>
  );
}
