import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4" role="status">
      <span className="sr-only">Loading map</span>
      <Skeleton className="h-5 w-24" aria-hidden />
      <Skeleton className="h-24 w-full rounded-xl" aria-hidden />
      <Skeleton className="h-72 w-full rounded-xl sm:h-[480px]" aria-hidden />
    </div>
  );
}
