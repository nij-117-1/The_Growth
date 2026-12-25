import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { DailyTaskPage } from "@/features/practice/daily-task/components/DailyTaskPage";
import { getDailyTaskPageData } from "@/features/practice/daily-task/lib/page-data";

export const metadata: Metadata = {
  title: "Task of the Day | Practice",
  description: "One small practice task for your subject today, with your last five tasks.",
};

export const dynamic = "force-dynamic";

export default async function DailyTaskRoutePage() {
  const data = await getDailyTaskPageData();
  return (
    <>
      <SetPageTitle title="Task of the Day" />
      <DailyTaskPage initial={data} />
    </>
  );
}
