// src/features/growth/components/PastReviews.tsx
/** Earlier reviews, collapsed. Delete takes two taps and names the week. */
"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteWeeklyReviewAction } from "../actions";
import type { WeeklyReview } from "../lib/reviews";

export function PastReviews({ reviews }: { reviews: WeeklyReview[] }) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove(week: string) {
    if (confirming !== week) {
      setConfirming(week);
      return;
    }
    startTransition(async () => {
      try {
        const result = await deleteWeeklyReviewAction(week);
        if (!result.ok) toast.error(result.error);
      } catch {
        toast.error("Could not reach the server. Try again.");
      }
      setConfirming(null);
    });
  }

  if (reviews.length === 0) return <p className="text-sm text-muted-foreground">Your earlier reviews will appear here.</p>;

  return (
    <ul className="space-y-2">
      {reviews.map((review) => (
        <li key={review.week}>
          <details className="rounded-xl border border-border bg-card px-4">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Week of {review.week}</summary>
            <dl className="space-y-2 pb-3 text-sm break-words whitespace-pre-wrap">
              {[
                ["Went well", review.wentWell],
                ["Got in the way", review.blocked],
                ["Change", review.changeNext],
              ]
                .filter(([, text]) => text)
                .map(([label, text]) => (
                  <div key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd>{text}</dd>
                  </div>
                ))}
            </dl>
            <Button
              type="button"
              variant={confirming === review.week ? "destructive" : "ghost"}
              className="mb-3 h-11"
              disabled={pending}
              onClick={() => remove(review.week)}
              onBlur={() => setConfirming(null)}
            >
              {confirming === review.week ? `Tap again to delete week of ${review.week}` : "Delete"}
            </Button>
          </details>
        </li>
      ))}
    </ul>
  );
}
