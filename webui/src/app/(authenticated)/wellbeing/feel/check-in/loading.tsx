import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading your check-ins" className="mx-auto w-full max-w-6xl space-y-4">
      <p className="text-sm text-muted-foreground">Loading your past check-ins…</p>
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
