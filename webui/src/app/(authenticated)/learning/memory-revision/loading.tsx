import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6" role="status">
      <span className="sr-only">Loading saved sets</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between" aria-hidden>
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-11 w-36 sm:h-9" />
      </div>
      <div className="grid gap-4 md:grid-cols-2" aria-hidden>
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    </div>
  );
}
