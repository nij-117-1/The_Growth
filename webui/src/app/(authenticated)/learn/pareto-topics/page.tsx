import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadParetoListsForCurrentUser } from "@/features/learning/pareto-topics/lib/store";
import { ParetoListsView } from "@/features/learning/pareto-topics/components/ParetoListsView";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "80/20 Topics",
  description: "Find the handful of topics that cover most of the day-to-day work in a field, with key ideas and what can wait.",
};

export default async function ParetoTopicsPage() {
  const lists = await loadParetoListsForCurrentUser();

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <SetPageTitle title="80/20 Topics" />
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">80/20 Topics</h1>
        <p className="text-sm text-muted-foreground">Entering a new field? Find the few topics that cover most of the real work.</p>
      </div>
      <ParetoListsView initialLists={lists} />
    </div>
  );
}
