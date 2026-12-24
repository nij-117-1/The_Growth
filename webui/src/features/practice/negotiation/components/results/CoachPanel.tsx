// src/features/practice/negotiation/components/results/CoachPanel.tsx
/**
 * The coach, kept outside the chat. It shows the latest review of a draft the trainee asked about,
 * with what worked, what to change, and a rewrite they can load back into the composer. Earlier
 * reviews sit in a collapsed list. The NPC never sees anything here.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { Check, GraduationCap, Loader2, Scissors, Wand2 } from "lucide-react";
import type { DraftReview, SavedDraftReview } from "../../types";

function ratingTone(rating: number): string {
  if (rating >= 7) return "bg-success";
  if (rating >= 4) return "bg-primary";
  return "bg-destructive";
}

function ReviewBody({ review, onUse }: { review: DraftReview; onUse?: (text: string) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-bold tabular-nums">{review.effectiveness_rating}</span>
          <span className="text-sm text-muted-foreground">/ 10</span>
        </div>
        <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full", ratingTone(review.effectiveness_rating))}
            style={{ width: `${review.effectiveness_rating * 10}%` }}
          />
        </div>
      </div>

      {review.tactics_used.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {review.tactics_used.map((tactic) => (
            <span key={tactic} className="rounded-full bg-muted px-2 py-0.5 text-xs capitalize">
              {tactic.replace(/_/g, " ")}
            </span>
          ))}
        </div>
      )}

      <MarkdownContent content={review.coach_message} listen={false} className="text-sm text-muted-foreground" />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <Check className="h-4 w-4 text-success" /> What worked
          </p>
          {review.what_worked.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {review.what_worked.map((item) => (
                <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
              ))}
            </ul>
          ) : (
            <p className="pl-5 text-sm text-muted-foreground">Nothing stood out yet.</p>
          )}
        </div>
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <Scissors className="h-4 w-4 text-destructive" /> What to change
          </p>
          {review.what_to_change.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {review.what_to_change.map((item) => (
                <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
              ))}
            </ul>
          ) : (
            <p className="pl-5 text-sm text-muted-foreground">No changes needed.</p>
          )}
        </div>
      </div>

      <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
        <p className="text-sm font-semibold">Suggested rewrite</p>
        <MarkdownContent content={review.suggested_rewrite} listen={false} className="text-sm" />
        {onUse && (
          <Button
            type="button"
            variant="outline"
            className="h-11 gap-1.5 sm:h-8"
            onClick={() => onUse(review.suggested_rewrite)}
          >
            <Wand2 className="h-4 w-4" />
            Use this rewrite
          </Button>
        )}
      </div>
    </div>
  );
}

interface CoachPanelProps {
  reviews: SavedDraftReview[];
  isPending: boolean;
  error: string | null;
  /** Loads a rewrite into the composer. Omit when the composer is not available (session closed or ending). */
  onUseRewrite?: (text: string) => void;
}

export function CoachPanel({ reviews, isPending, error, onUseRewrite }: CoachPanelProps) {
  const [latest, ...earlier] = reviews;

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <GraduationCap className="h-4 w-4 text-primary" />
            Coach
          </p>
          {reviews.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {reviews.length} review{reviews.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {isPending && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            The coach is reading your draft…
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {!latest && !isPending && (
          <p className="text-sm text-muted-foreground">
            Write a draft in the chat box and choose <span className="font-medium text-foreground">Review with coach</span>.
            The coach comments here. The opponent does not see your draft until you submit it to them.
          </p>
        )}

        {latest && (
          <>
            <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-sm">
              <p className="text-xs font-medium text-muted-foreground">Latest draft</p>
              <p className="line-clamp-3 whitespace-pre-wrap break-words">{latest.draft}</p>
            </div>
            <ReviewBody review={latest.review} onUse={onUseRewrite} />
          </>
        )}

        {earlier.length > 0 && (
          <Disclosure title={`Earlier reviews (${earlier.length})`}>
            <div className="space-y-4">
              {earlier.map((item) => (
                <div key={item.id} className="space-y-3 border-b border-border pb-4 last:border-b-0 last:pb-0">
                  <p className="line-clamp-2 text-xs text-muted-foreground">{item.draft}</p>
                  <ReviewBody review={item.review} onUse={onUseRewrite} />
                </div>
              ))}
            </div>
          </Disclosure>
        )}
      </CardContent>
    </Card>
  );
}
