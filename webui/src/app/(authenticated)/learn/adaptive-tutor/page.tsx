import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LearnATopicFrame } from "@/features/learn/learn-a-topic/components/LearnATopicFrame";
import { AdaptiveTutorPage } from "@/features/learning/tutor/components/pages/AdaptiveTutorPage";

export const metadata: Metadata = {
  title: "Explain | Learn a topic",
  description: "Get something explained at your level, then check you understood it.",
};

export default function AdaptiveTutorRoutePage() {
  return (
    <>
      <SetPageTitle title="Learn a topic" />
      <LearnATopicFrame mode="explain" description={metadata.description ?? ""}>
        <Suspense fallback={null}>
          <AdaptiveTutorPage />
        </Suspense>
      </LearnATopicFrame>
    </>
  );
}
