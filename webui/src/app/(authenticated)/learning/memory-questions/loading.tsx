import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4" role="status">
      <span className="sr-only">Loading your question bank</span>
      <Skeleton className="h-8 w-48" aria-hidden />
      <Skeleton className="h-11 w-full rounded-xl" aria-hidden />
      <Skeleton className="h-40 w-full rounded-xl" aria-hidden />
    </div>
  );
}
