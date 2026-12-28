"use client";

import { Button } from "@/components/ui/button";

/** Next.js passes `reset` (not `retry`) to error boundaries. Calling it re-renders the segment. */
export default function BodyError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Body</h1>
      </header>
      <div role="alert" className="space-y-3 rounded-xl border border-destructive/40 p-4 text-destructive">
        <p>Your Body data could not be loaded. Nothing was lost or changed.</p>
        <Button className="min-h-11" onClick={reset}>Try again</Button>
      </div>
    </div>
  );
}
