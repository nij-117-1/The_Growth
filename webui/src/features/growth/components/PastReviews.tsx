// src/features/growth/components/PastReviews.tsx
/** Earlier reviews, collapsed. Delete takes two taps and names the week. */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteWeeklyReviewAction } from "../actions";
import { CHANGE_CHECK_OPTIONS, formatWeekDate, type WeeklyReview } from "../lib/reviews";

const CHECK_LABEL = Object.fromEntries(CHANGE_CHECK_OPTIONS.map((option) => [option.value, option.label])) as Record<string, string>;

/** A made-up review, labelled as one, so an empty list still shows what a saved review looks like. */
function ExampleReview() {
  return (
    <div className="rounded-xl border border-dashed border-border p-4 text-sm">
      <p className="mb-2 font-medium">Example, not your data</p>
      <dl className="space-y-2 break-words">
        <div>
          <dt className="text-muted-foreground">Went well</dt>
          <dd>Practised speaking three times</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Got in the way</dt>
          <dd>Late meetings pushed study to midnight</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Change</dt>
          <dd>Study for 20 minutes before work</dd>
        </div>
      </dl>
    </div>
  );
}

export function PastReviews({ reviews }: { reviews: WeeklyReview[] }) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function remove(week: string) {
    if (confirming !== week) {
      setConfirming(week);
      return;
    }
    startTransition(async () => {
      try {
        const result = await deleteWeeklyReviewAction(week);
        if (result.ok) router.refresh();
        else toast.error(result.error);
      } catch {
        toast.error("Could not reach the server. Try again.");
      }
      setConfirming(null);
    });
  }

  if (reviews.length === 0)
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Your earlier reviews will appear here once you save one.</p>
        <ExampleReview />
      </div>
    );

  return (
    <ul className="space-y-2">
      {reviews.map((review) => (
        <li key={review.week}>
          <details className="rounded-xl border border-border bg-card px-4">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Week of {formatWeekDate(review.week, true)}</summary>
            <dl className="space-y-2 pb-3 text-sm break-words whitespace-pre-wrap">
              {[
                ["Went well", review.wentWell],
                ["Got in the way", review.blocked],
                ["Change", review.changeNext],
                ["Last week's change", review.lastChangeDone ? CHECK_LABEL[review.lastChangeDone] : ""],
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
              {confirming === review.week ? `Tap again to delete week of ${formatWeekDate(review.week, true)}` : "Delete"}
            </Button>
          </details>
        </li>
      ))}
    </ul>
  );
}
