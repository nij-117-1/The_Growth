import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { GenerateTopicsView } from "@/features/learning/topic-suggestions/components/GenerateTopicsView";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function NewTopicSuggestionsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <SetPageTitle title="Suggest topics" />
      <GenerateTopicsView />
    </div>
  );
}
