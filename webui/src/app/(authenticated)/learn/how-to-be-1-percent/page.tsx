import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listOnePercentSessionsAction } from "@/features/learning/one-percent/actions/one-percent";
import { OnePercentPage } from "@/features/learning/one-percent/components/OnePercentPage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "How to Be 1% | Learning",
  description: "Tell the coach a field. Get a plan based on what the most accomplished people in it do, and change it as you go.",
};

export default async function HowToBeOnePercentPage() {
  const list = await listOnePercentSessionsAction();
  return (
    <>
      <SetPageTitle title="How to Be 1%" />
      <Suspense fallback={null}>
        <OnePercentPage initial={list} />
      </Suspense>
    </>
  );
}
