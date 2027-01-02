import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listOnePercentSessionsAction } from "@/features/learning/one-percent/actions/one-percent";
import { OnePercentPage } from "@/features/learning/one-percent/components/OnePercentPage";
import { StudyPlanFrame } from "@/features/learn/study-plan/components/StudyPlanFrame";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const DESCRIPTION = "Tell the coach a field. Get a plan based on what the most accomplished people in it do, and change it as you go.";

export const metadata: Metadata = {
  title: "How to Be 1% | Study Plan",
  description: DESCRIPTION,
};

export default async function HowToBeOnePercentPage() {
  const list = await listOnePercentSessionsAction();
  return (
    <>
      <SetPageTitle title="Study Plan" />
      <StudyPlanFrame mode="one-percent" description={DESCRIPTION}>
        <Suspense fallback={null}>
          <OnePercentPage initial={list} />
        </Suspense>
      </StudyPlanFrame>
    </>
  );
}
