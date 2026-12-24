// src/features/practice/foresight-trainer/components/results/ForesightReport.tsx
/**
 * The end-of-scenario report, with its loading and retry states, and the next step: practise the
 * weak spot in a new scenario.
 */
"use client";

import { Loader2, RefreshCw, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { reportMarkdown, transcriptMarkdown } from "../../lib/session";
import type { ForesightSession } from "../../types";

interface ForesightReportProps {
  session: ForesightSession;
  pending: boolean;
  busy: boolean;
  error: string | null;
  onRetry: () => void;
  onPractiseFocus: (focus: string) => void;
}

export function ForesightReport({ session, pending, busy, error, onRetry, onPractiseFocus }: ForesightReportProps) {
  const { report } = session;

  if (!report) {
    return (
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <h2 className="text-sm font-semibold">Scenario report</h2>
          {pending ? (
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
              Writing your report…
            </p>
          ) : (
            <>
              <p className="text-sm">The scenario is finished and your feedback is kept. The report is not written yet.</p>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="button" variant="outline" onClick={onRetry} disabled={busy} className="h-11 sm:h-11 gap-2 lg:h-9">
                <RefreshCw className="h-4 w-4" />
                Write my report
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Scenario complete. You played it as</p>
          <h2 className="text-lg font-bold">{report.archetype}</h2>
          <p className="text-sm text-muted-foreground">
            Skill level: <span className="capitalize">{report.skill_assessment}</span>
          </p>
        </div>
        <MarkdownContent content={reportMarkdown(report)} layout="cards" listen={false} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" onClick={() => onPractiseFocus(report.recommended_focus)} className="h-11 sm:h-11 gap-2 lg:h-9">
            <Target className="h-4 w-4" />
            Practise this next
          </Button>
          <ResultActions filename="foresight-scenario" getText={() => transcriptMarkdown(session)} />
        </div>
      </CardContent>
    </Card>
  );
}
