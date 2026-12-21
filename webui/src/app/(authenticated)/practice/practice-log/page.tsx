import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PracticeLogPage } from "@/features/practice/practice-log/components/PracticeLogPage";
import { getPracticeLogPageData } from "@/features/practice/practice-log/lib/page-data";

export const metadata: Metadata = {
  title: "Practice Log & Timer | Practice",
  description: "Log practice sessions, run a round timer, and see your weekly minutes and streaks for a physical or creative skill.",
};

export const dynamic = "force-dynamic";

export default async function PracticeLogRoutePage() {
  const data = await getPracticeLogPageData();
  return (
    <>
      <SetPageTitle title="Practice Log & Timer" />
      <PracticeLogPage initial={data} />
    </>
  );
}
