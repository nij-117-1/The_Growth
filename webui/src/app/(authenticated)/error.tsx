"use client";

/**
 * Error boundary for authenticated pages. Same layout as loading and not-found:
 * icon, one heading, one sentence, clear actions. Announced to screen readers.
 */
import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AuthenticatedError({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error("Authenticated layout error:", error);
  }, [error]);

  return (
    <div role="alert" className="flex min-h-[60dvh] flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-destructive/10 sm:size-20">
        <AlertTriangle className="size-8 text-destructive sm:size-10" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
        <p className="mx-auto max-w-md text-sm text-muted-foreground">
          An unexpected error occurred. Try again, or go back to the dashboard. If it keeps happening, contact support
          {error.digest ? ` and quote reference ${error.digest}` : ""}.
        </p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-2 sm:w-auto sm:max-w-none sm:flex-row">
        <Button onClick={reset} className="h-11 gap-2 sm:h-9">
          <RotateCcw className="size-4" aria-hidden="true" />
          Try again
        </Button>
        <Button asChild variant="outline" className="h-11 sm:h-9">
          <Link href="/dashboard">Go to Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
