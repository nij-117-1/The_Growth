"use client";

import { Button } from "@/components/ui/button";

export default function ScoresError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto w-full max-w-6xl space-y-3 rounded-xl border border-border bg-card p-6">
      <h2 className="text-lg font-semibold">Your scoreboard could not be loaded</h2>
      <p className="text-muted-foreground">Your results have not been changed. Please try again.</p>
      <Button type="button" className="min-h-11" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
