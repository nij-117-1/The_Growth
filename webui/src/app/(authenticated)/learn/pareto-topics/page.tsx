import { Metadata } from "next";
import { ListChecks } from "lucide-react";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PageHeader } from "@/features/common/components/page-header";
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
      <PageHeader
        icon={ListChecks}
        title="80/20 Topics"
        description="Entering a new field? Find the few topics that cover most of the real work."
      />
      <ParetoListsView initialLists={lists} />
    </div>
  );
}
