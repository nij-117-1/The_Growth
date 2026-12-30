/**
 * Result side: before a rewrite, the estimate and the Humanize action. After a
 * rewrite, before/after scores, the new text, then the details.
 */
"use client";

import { AlertTriangle, Loader2, ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AiDetectorWizard } from "../../hooks/useAiDetectorWizard";
import { HumanizeControls } from "../HumanizeControls";
import { DetectionResultCard } from "../results/DetectionResultCard";
import { MarkedTextCard } from "../results/MarkedTextCard";
import { RewriteCard } from "../results/RewriteCard";
import { ScoreComparison } from "../results/ScoreComparison";

const EXAMPLE_TEXT =
  "In today's fast-paced digital landscape, effective communication has become more important than ever. Furthermore, organizations must leverage innovative tools to foster collaboration and drive meaningful outcomes. Moreover, it is essential to recognize that every team member plays a crucial role in this journey. By embracing a culture of openness and continuous improvement, businesses can unlock their full potential. In conclusion, communication is not merely a soft skill, but a cornerstone of sustainable success.";

export function AiDetectorResultPanel({ wizard }: { wizard: AiDetectorWizard }) {
  const { draft, isBusy, humanize, recheck } = wizard;
  const { detect, humanize: rewrite } = draft;

  if (!detect) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center gap-3 py-8 text-center sm:py-10">
          <ScanSearch className="h-8 w-8 text-muted-foreground/50" aria-hidden />
          <p className="text-sm font-medium">Check a text, then humanize it</p>
          <p className="max-w-md text-sm text-muted-foreground">
            You get an estimate with the phrases behind it, for example stacked
            &ldquo;Furthermore&hellip; Moreover&hellip; In conclusion&rdquo;. One more click
            rewrites the text and checks it again.
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-11 lg:h-9"
            // Never replaces typed text.
            disabled={!wizard.hydrated || isBusy || wizard.text.trim() !== ""}
            onClick={() => wizard.patch({ text: EXAMPLE_TEXT })}
          >
            Fill in an example
          </Button>
          {wizard.text.trim() !== "" && (
            <p className="text-xs text-muted-foreground">
              The example is for an empty text box, so your text is not replaced.
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  const error = humanize.error ?? recheck.error;
  const errorBanner = error && (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{error}</span>
    </div>
  );

  if (!rewrite) {
    return (
      <>
        <DetectionResultCard title="Estimate for your text" result={detect} detailsOpen />
        <MarkedTextCard text={draft.originalText} flagged={detect.flagged_patterns} />
        {errorBanner}
        <Card className="max-sm:py-0">
          <CardContent className="space-y-3 p-4 sm:p-5">
            <div>
              <h2 className="text-sm font-semibold">Make it sound more natural</h2>
              <p className="text-xs text-muted-foreground">
                Rewrites the checked text using the notes above, then checks the rewrite.
              </p>
            </div>
            <HumanizeControls wizard={wizard} label="Humanize and re-check" again={false} />
          </CardContent>
        </Card>
      </>
    );
  }

  return (
    <>
      {errorBanner}
      {draft.recheck ? (
        <ScoreComparison before={detect} after={draft.recheck} />
      ) : (
        !recheck.isPending && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm">
            <span>The rewrite has not been checked yet.</span>
            <Button type="button" variant="outline" className="h-11 lg:h-8" disabled={isBusy} onClick={wizard.recheckRewrite}>
              Check the rewrite
            </Button>
          </div>
        )
      )}
      {recheck.isPending && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
          Scoring the rewrite…
        </p>
      )}
      <RewriteCard
        result={rewrite}
        disabled={isBusy}
        onEdit={() => wizard.patch({ text: rewrite.humanized_text })}
      />
      <details className="rounded-xl border border-border bg-card">
        <summary className="flex min-h-11 cursor-pointer items-center rounded-xl px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Not happy? Rewrite it again
        </summary>
        <div className="space-y-2 px-4 pb-4">
          <p className="text-xs text-muted-foreground">
            Improves the rewrite above and replaces it. Copy it first if you want to keep it.
          </p>
          <HumanizeControls wizard={wizard} label="Rewrite again" again />
        </div>
      </details>
      <details className="rounded-xl border border-border">
        <summary className="flex min-h-11 cursor-pointer items-center rounded-xl px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {draft.recheck ? "Why these scores" : "Why this score"}
        </summary>
        <div className="space-y-3 p-2 sm:p-3">
          {draft.recheck && <DetectionResultCard title="The rewrite" result={draft.recheck} />}
          <DetectionResultCard title="Your original text" result={detect} />
          <MarkedTextCard text={draft.originalText} flagged={detect.flagged_patterns} />
        </div>
      </details>
    </>
  );
}
