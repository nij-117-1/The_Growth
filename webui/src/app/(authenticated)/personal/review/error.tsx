"use client";

// Shown when saved reviews cannot be read. Nothing is written by this page, so the data is left as it is.
import { ErrorState } from "@/features/common/components/states";

export default function WeeklyReviewError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-6xl">
      <ErrorState
        message={
          <>
            <p className="font-semibold">Your weekly reviews could not be read.</p>
            <p className="text-muted-foreground">Nothing was changed. Try again in a moment.</p>
          </>
        }
        onRetry={() => reset()}
      />
    </div>
  );
}
