import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 max-md:space-y-4" role="status">
      <span className="sr-only">Loading your memory items</span>
      <div className="flex flex-col gap-3 max-md:flex-row max-md:items-center max-md:justify-between sm:flex-row sm:items-start sm:justify-between" aria-hidden>
        <div className="min-w-0 space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72 max-w-full max-md:hidden" />
        </div>
        <Skeleton className="h-11 sm:h-11 w-28 shrink-0 md:h-9 md:w-36" />
      </div>
      <div aria-hidden className="md:hidden">
        <Skeleton className="h-36 w-full rounded-xl" />
      </div>
      <div className="grid gap-4 md:grid-cols-2" aria-hidden>
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    </div>
  );
}
