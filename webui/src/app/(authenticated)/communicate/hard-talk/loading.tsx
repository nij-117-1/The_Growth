import { MessageCircleWarning } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { LoadingState } from "@/features/common/components/states";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <PageHeader
        icon={MessageCircleWarning}
        title="Hard conversation"
        description="Calm down, understand them, find your words, rehearse, then have the talk."
      />
      <LoadingState label="Loading your saved plans…" />
    </div>
  );
}
