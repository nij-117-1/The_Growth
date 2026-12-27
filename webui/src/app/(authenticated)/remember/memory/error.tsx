"use client";

import { Button } from "@/components/ui/button";

export default function MemoryDrillsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto flex w-full max-w-2xl flex-col items-center gap-3 rounded-lg border bg-card p-8 text-center">
      <p className="font-semibold">Could not load Memory Drills</p>
      <p className="text-sm text-muted-foreground">Your saved levels and palaces have not changed. Please try again.</p>
      <Button type="button" className="h-11" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
