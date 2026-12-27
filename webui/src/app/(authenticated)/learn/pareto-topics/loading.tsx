import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6" role="status">
      <span className="sr-only">Loading topic lists</span>
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-3 sm:grid-cols-2" aria-hidden>
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    </div>
  );
}
