import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6" role="status">
      <span className="sr-only">Loading this roadmap</span>
      <Skeleton className="h-6 w-24" aria-hidden />
      <Skeleton className="h-10 w-72 max-w-full" aria-hidden />
      <div className="space-y-3" aria-hidden>
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    </div>
  );
}
