// src/features/practice/negotiation/components/results/NegotiationReport.tsx
/**
 * Full performance report for a completed negotiation session.
 */
"use client";

import { useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { RotateCcw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { EvaluateSessionResponse, InternalPosition, NegotiationScenario } from "../../types";
import { reportMarkdown } from "../../lib/report";

interface NegotiationReportProps {
  report: EvaluateSessionResponse;
  outcome: string;
  scenario: NegotiationScenario;
  position?: InternalPosition;
  onRetry: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  preparation: "Preparation",
  communication: "Communication",
  strategy: "Strategy",
  listening: "Listening",
  problem_solving: "Problem solving",
  flexibility: "Flexibility",
};

export function NegotiationReport({ report, outcome, scenario, position, onRetry }: NegotiationReportProps) {
  const written = reportMarkdown(report, scenario, position);
  const exportText = () => `# ${scenario.title}\n\nScore: ${report.overall_score}/100. Outcome: ${outcome}\n\n${written}`;
  // The debrief appears above the chat the user was just in, so bring it into view.
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, []);

  return (
    <div ref={ref} className="scroll-mt-[calc(var(--navbar-height,4rem)+1rem)] space-y-3">
    <Card>
      <CardContent className="space-y-5 p-5">
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
          <Trophy className="h-5 w-5 shrink-0 text-primary" />
          <div className="space-y-1">
            <p className="text-sm font-medium">Session score</p>
            <p className="text-2xl font-bold tabular-nums">
              {report.overall_score}
              <span className="text-sm font-normal text-muted-foreground">/100</span>
            </p>
          </div>
          <p className="ml-auto max-w-xs sm:text-right text-sm text-muted-foreground">{outcome}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          {Object.entries(report.scores_by_category).map(([key, value]) => (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{CATEGORY_LABELS[key] ?? key}</span>
                <span className="font-semibold tabular-nums">{value}/10</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  aria-hidden
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(100, (value / 10) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 max-lg:[&_button]:min-h-11 max-lg:[&_button]:min-w-11">
          <Button type="button" className="h-11 max-lg:h-11! gap-1.5 max-sm:w-full lg:h-8" onClick={onRetry}>
            <RotateCcw className="h-4 w-4" />
            Practise this again
          </Button>
          <ResultActions getText={exportText} filename={`negotiation-${scenario.title}`} />
        </div>
      </CardContent>
    </Card>
    <MarkdownContent content={written} layout="cards" listen={false} />
    </div>
  );
}
