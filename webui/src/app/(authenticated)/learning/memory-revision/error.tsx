"use client";

import { Button } from "@/components/ui/button";

export default function MemoryError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto flex w-full max-w-2xl flex-col items-center gap-3 rounded-lg border bg-card p-8 text-center">
      <p className="font-semibold">Could not load your memory items</p>
      <p className="text-sm text-muted-foreground">Your saved data has not changed. Please try again.</p>
      <Button type="button" className="h-11 sm:h-11 md:h-9" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
