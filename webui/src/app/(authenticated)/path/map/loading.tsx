import { Skeleton } from "@/components/ui/skeleton";

/** Same shape as the map: a title, the next-step card, then the stage trail. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading your path" className="mx-auto w-full max-w-6xl space-y-5">
      <Skeleton className="h-10 w-48" />
      <p className="sr-only">Loading your path</p>
      <Skeleton className="h-32 w-full rounded-xl" />
      <div className="space-y-3">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
    </div>
  );
}
