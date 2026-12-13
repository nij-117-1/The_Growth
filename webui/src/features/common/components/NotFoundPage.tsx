// src/features/common/components/NotFoundPage.tsx
/**
 * Shared "page not found" state: same layout as the error and loading states.
 */
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FileQuestion } from "lucide-react";

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-muted sm:size-20">
        <FileQuestion className="size-8 text-muted-foreground sm:size-10" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
        <p className="mx-auto max-w-md text-sm text-muted-foreground">
          The page you are looking for does not exist or has been moved.
        </p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-2 sm:w-auto sm:max-w-none sm:flex-row">
        <Button asChild className="h-11 sm:h-9">
          <Link href="/dashboard">Go to Dashboard</Link>
        </Button>
        <Button asChild variant="outline" className="h-11 sm:h-9">
          <Link href="/learning">Browse tools</Link>
        </Button>
      </div>
    </div>
  );
}
