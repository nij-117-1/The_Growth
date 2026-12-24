import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { AdaptiveTutorPage } from "@/features/learning/tutor/components/pages/AdaptiveTutorPage";

export const metadata: Metadata = {
  title: "Adaptive Tutor | Learning",
  description: "Get something explained at your level, then check you understood it.",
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
