import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6" role="status">
      <span className="sr-only">Loading topic list</span>
      <Skeleton className="h-11 w-40" />
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-28 w-full rounded-xl" aria-hidden />
      <Skeleton className="h-36 w-full rounded-xl" aria-hidden />
    </div>
  );
}
