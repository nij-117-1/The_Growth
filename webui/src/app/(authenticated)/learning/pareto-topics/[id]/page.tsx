import Link from "next/link";
import { ListChecks } from "lucide-react";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { buttonVariants } from "@/components/ui/button";
import { loadParetoListsForCurrentUser } from "@/features/learning/pareto-topics/lib/store";
import { ParetoListDetail } from "@/features/learning/pareto-topics/components/ParetoListDetail";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface ParetoListPageProps {
  params: Promise<{ id: string }>;
}

export default async function ParetoListPage({ params }: ParetoListPageProps) {
  const { id } = await params;
  const lists = await loadParetoListsForCurrentUser();
  const list = lists.find((item) => item.id === id);

  if (!list) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <SetPageTitle title="80/20 Topics" />
        <div className="flex flex-col items-center gap-2 rounded-lg border bg-card p-8 text-center">
          <ListChecks className="size-8 text-muted-foreground" />
          <h1 className="text-lg font-semibold">List not found</h1>
          <p className="text-sm text-muted-foreground">It may have been deleted.</p>
          <Link href="/learning/pareto-topics" className={buttonVariants({ variant: "outline" })}>
            All topic lists
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <SetPageTitle title={list.form.field || "80/20 Topics"} />
      <ParetoListDetail initialList={list} />
    </div>
  );
}
