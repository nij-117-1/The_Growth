"use client";

import { Button } from "@/components/ui/button";

export default function CoachError({ retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto w-full max-w-2xl space-y-3 rounded-xl border bg-card p-4">
      <p className="font-semibold">Coach circle could not be loaded.</p>
      <p className="text-sm text-muted-foreground">Nothing was changed. Try again.</p>
      <Button type="button" className="min-h-11" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
