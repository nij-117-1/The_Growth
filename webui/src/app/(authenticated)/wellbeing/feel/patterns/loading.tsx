import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading your patterns" className="mx-auto w-full max-w-6xl space-y-4">
      <p className="text-sm text-muted-foreground">Counting your patterns…</p>
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
