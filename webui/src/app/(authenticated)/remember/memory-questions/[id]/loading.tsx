import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-5" role="status">
      <span className="sr-only">Loading this question</span>
      <Skeleton className="h-5 w-32" aria-hidden />
      <Skeleton className="h-48 w-full rounded-xl" aria-hidden />
    </div>
  );
}
