/**
 * The review of one joke: verdict first, then the stronger version with its actions, then the
 * detail cards.
 */
"use client";

import { RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { humanize } from "../lib/labels";
import { reviewMarkdown } from "../lib/review";
import { scoreChain } from "../lib/trail";
import type { WorkshopResult } from "../types";
import { AiLabel } from "./AiNotice";
import { SaveJokeButton } from "./SaveJokeButton";

interface ReviewResultProps {
  result: WorkshopResult;
  /** True when the joke in the box is no longer the one this review is about. */
  outdated: boolean;
  busy: boolean;
  onUseRewrite: () => void;
  onPractise: () => void;
  onRegenerate: () => void;
}

export function ReviewResult({ result, outdated, busy, onUseRewrite, onPractise, onRegenerate }: ReviewResultProps) {
  const { review, previousScore, joke } = result;
  const markdown = reviewMarkdown(review);
  const score = review.overall_score.toFixed(1);
  const trail = result.history ?? [];
  const chain = scoreChain(
    trail.map((step) => step.score),
    1,
  );

  return (
    <div className="space-y-4">
      {outdated && (
        <p className="rounded-lg border border-border bg-muted/50 p-3 text-sm">
          You changed the joke. This review is for the earlier version.
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm text-muted-foreground">Your version</p>
          <p className="text-3xl font-bold tabular-nums">
            {score}
            <span className="text-base font-normal text-muted-foreground">/10</span>
          </p>
          {trail.length > 1 ? (
            <p className="text-sm text-muted-foreground tabular-nums">Score by version: {chain}</p>
          ) : (
            previousScore !== null && (
              <p className="text-sm text-muted-foreground tabular-nums">Last version: {previousScore.toFixed(1)}</p>
            )
          )}
        </div>
        <Badge variant="secondary">Likely reaction: {humanize(review.predicted_response)}</Badge>
      </div>

      <section aria-labelledby="stronger-heading" className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
        <h2 id="stronger-heading" className="text-sm font-semibold">
          Stronger version
        </h2>
        <p className="whitespace-pre-line break-words text-base">{review.rewritten_joke}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" className="h-11 gap-1.5 sm:h-11 lg:h-8" onClick={onUseRewrite} disabled={busy}>
            <RefreshCw className="h-4 w-4" aria-hidden />
            Use this version
          </Button>
          <SaveJokeButton
            key={review.rewritten_joke}
            input={{ source: "rewrite", setup: "", punchline: "", joke: review.rewritten_joke }}
          />
          <Button type="button" variant="ghost" className="h-11 sm:h-11 lg:h-8" onClick={onPractise}>
            Practice telling it
          </Button>
        </div>
      </section>

      <MarkdownContent content={markdown} layout="cards" className="text-sm" enableMath={false} />

      <AiLabel />
      <div className="flex flex-wrap items-center gap-2">
        <ResultActions
          getText={() =>
            `Your version (${score}/10):\n${joke}\n\nStronger version:\n${review.rewritten_joke}\n\n${markdown}`
          }
          filename="joke-review"
          onRegenerate={onRegenerate}
          disabled={busy}
        />
        <SaveJokeButton
          key={joke}
          idleLabel="Save my version"
          input={{ source: "own", setup: "", punchline: "", joke }}
        />
      </div>
    </div>
  );
}
