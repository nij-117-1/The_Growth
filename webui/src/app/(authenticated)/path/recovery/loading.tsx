import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" className="mx-auto w-full max-w-6xl space-y-4">
      <span className="sr-only">Loading your body log</span>
      <Skeleton className="h-14 w-64 max-w-full" />
      <Skeleton className="h-32 w-full" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}
