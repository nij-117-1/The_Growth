import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6" role="status">
      <span className="sr-only">Loading saved set</span>
      <Skeleton className="h-11 w-40" aria-hidden />
      <div className="space-y-2" aria-hidden>
        <Skeleton className="h-8 w-3/4 max-w-md" />
        <Skeleton className="h-4 w-56 max-w-full" />
      </div>
      <Skeleton className="h-24 w-full rounded-xl" aria-hidden />
      <Skeleton className="h-40 w-full rounded-xl" aria-hidden />
    </div>
  );
}
