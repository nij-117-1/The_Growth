import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MartialArtsPage } from "@/features/practice/martial-arts/components/MartialArtsPage";
import { getMartialArtsPageData } from "@/features/practice/martial-arts/lib/page-data";

export const metadata: Metadata = {
  title: "Boxing Coach | Wellbeing",
  description: "Train basic boxing alone: a session for today, a technique path, and self-check pass tests.",
};

export const dynamic = "force-dynamic";

export default async function MartialArtsRoutePage() {
  const data = await getMartialArtsPageData();
  return (
    <>
      <SetPageTitle title="Boxing Coach" />
      <MartialArtsPage initial={data} />
    </>
  );
}
