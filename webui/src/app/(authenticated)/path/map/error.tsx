"use client";

import { ErrorState } from "@/features/common/components/states";

/** Next passes `reset` to error boundaries (not `retry`), so "Try again" re-renders this route. */
export default function PathMapError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-2xl">
      <ErrorState
        message={
          <>
            <p className="font-semibold">Your path could not be loaded.</p>
            <p className="text-muted-foreground">Nothing was deleted. Try again.</p>
          </>
        }
        onRetry={() => reset()}
      />
    </div>
  );
}
