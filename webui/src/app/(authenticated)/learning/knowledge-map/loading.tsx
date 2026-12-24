import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-4" role="status">
      <span className="sr-only">Loading maps</span>
      <Skeleton className="h-11 sm:h-11 w-full max-w-sm" />
      <div className="mx-auto w-full max-w-5xl space-y-4 pt-4" aria-hidden>
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
