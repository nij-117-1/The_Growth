import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listRoadmapsAction } from "@/features/learning/roadmap/actions/crud";
import { PlanHubPage } from "@/features/learning/roadmap/components/PlanHubPage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Plan | Learning",
  description: "Long-term roadmaps, a daily study plan, and one next step for right now.",
};

export default async function RoadmapPage() {
  const roadmaps = await listRoadmapsAction();

  return (
    <>
      <SetPageTitle title="Plan" />
      <Suspense fallback={null}>
        <PlanHubPage initialRoadmaps={roadmaps} />
      </Suspense>
    </>
  );
}
