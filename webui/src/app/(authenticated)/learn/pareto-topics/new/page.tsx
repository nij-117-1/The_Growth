import { ListChecks } from "lucide-react";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PageHeader } from "@/features/common/components/page-header";
import { ParetoNewView } from "@/features/learning/pareto-topics/components/ParetoNewView";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function NewParetoTopicsPage({
  searchParams,
}: {
  searchParams: Promise<{ field?: string | string[] }>;
}) {
  const { field } = await searchParams;
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <SetPageTitle title="New topic list" />
      <PageHeader
        icon={ListChecks}
        title="New topic list"
        description="Name a field and what you want from it. The list is saved when the topics come back."
      />
      <ParetoNewView initialField={typeof field === "string" ? field : ""} />
    </div>
  );
}
