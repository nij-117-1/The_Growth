import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ParetoNewView } from "@/features/learning/pareto-topics/components/ParetoNewView";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function NewParetoTopicsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <SetPageTitle title="New topic list" />
      <ParetoNewView />
    </div>
  );
}
