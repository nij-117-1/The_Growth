import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listRoadmapsAction } from "@/features/learning/roadmap/actions/crud";
import { PlanHubPage } from "@/features/learning/roadmap/components/PlanHubPage";
import { StudyPlanFrame } from "@/features/learn/study-plan/components/StudyPlanFrame";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const DESCRIPTION = "Long-term roadmaps, a daily study plan, and one next step for right now.";

export const metadata: Metadata = {
  title: "Plan | Study Plan",
  description: DESCRIPTION,
};

export default async function RoadmapPage() {
  const roadmaps = await listRoadmapsAction();

  return (
    <>
      <SetPageTitle title="Study Plan" />
      <StudyPlanFrame mode="plan" description={DESCRIPTION}>
        <Suspense fallback={null}>
          <PlanHubPage initialRoadmaps={roadmaps} />
        </Suspense>
      </StudyPlanFrame>
    </>
  );
}
