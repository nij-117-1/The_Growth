import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading your bounce-backs" className="mx-auto w-full max-w-6xl space-y-4">
      <p className="text-sm text-muted-foreground">Loading your bounce-backs…</p>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
