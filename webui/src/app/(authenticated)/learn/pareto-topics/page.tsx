import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadParetoListsForCurrentUser } from "@/features/learning/pareto-topics/lib/store";
import { ParetoListsView } from "@/features/learning/pareto-topics/components/ParetoListsView";
import { WhatToLearnNextFrame } from "@/features/learn/what-to-learn-next/components/WhatToLearnNextFrame";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const DESCRIPTION =
  "Entering a new field? Find the few topics that cover most of the day-to-day work, with key ideas and what can wait.";

export const metadata: Metadata = {
  title: "80/20 Topics | What to learn next",
  description: DESCRIPTION,
};

export default async function ParetoTopicsPage() {
  const lists = await loadParetoListsForCurrentUser();

  return (
    <>
      <SetPageTitle title="What to learn next" />
      <WhatToLearnNextFrame mode="pareto" description={DESCRIPTION}>
        <ParetoListsView initialLists={lists} />
      </WhatToLearnNextFrame>
    </>
  );
}
