import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4" role="status">
      <span className="sr-only">Loading your roadmaps</span>
      <Skeleton className="h-10 w-64 max-w-full" aria-hidden />
      <div className="grid gap-3 sm:grid-cols-2" aria-hidden>
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
    </div>
  );
}
