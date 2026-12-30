import { Skeleton } from "@/components/ui/skeleton";
import { LoadingState } from "@/features/common/components/states";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <LoadingState label="Loading your job board" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
