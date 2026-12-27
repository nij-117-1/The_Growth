"use client";

import { Button } from "@/components/ui/button";

export default function BodyError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-2xl space-y-3 rounded-xl border p-4">
      <p>Your Body data could not be loaded. Nothing was lost or changed.</p>
      <Button className="min-h-11" onClick={reset}>Try again</Button>
    </div>
  );
}
