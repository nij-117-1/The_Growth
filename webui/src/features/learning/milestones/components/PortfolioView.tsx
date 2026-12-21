// src/features/learning/milestones/components/PortfolioView.tsx
/**
 * The portfolio: every achieved milestone with its evidence, in date order. It renders the same
 * Markdown the learner can copy, download, or print (browser print, or "Save as PDF").
 */
"use client";

import { useMemo } from "react";
import { Printer, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { Milestone } from "../types";
import { portfolioMarkdown, portfolioOf } from "../lib/milestones";

// While printing, show only the portfolio. Static text, no user content.
const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #portfolio-print, #portfolio-print * { visibility: visible !important; }
  #portfolio-print { position: absolute; left: 0; top: 0; width: 100%; }
}`;

export function PortfolioView({ milestones, subjectName }: { milestones: readonly Milestone[]; subjectName?: string }) {
  const achieved = useMemo(() => portfolioOf(milestones), [milestones]);
  const markdown = useMemo(() => portfolioMarkdown(milestones, subjectName), [milestones, subjectName]);
  // The page title is shown above; the cards start at the first milestone.
  const body = markdown.replace(/^# .*\n+/, "");

  if (achieved.length === 0) {
    return (
      <EmptyResult
        icon={Trophy}
        title="Your portfolio is empty"
        description="Mark a milestone as achieved and attach evidence. It will appear here, in date order, ready to copy or print."
      />
    );
  }

  return (
    <div className="space-y-4">
      <style>{PRINT_CSS}</style>
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <ResultActions getText={() => markdown} filename="milestones-portfolio" />
        <Button type="button" variant="outline" className="min-h-11 sm:min-h-8" onClick={() => window.print()}>
          <Printer className="mr-1.5 h-4 w-4" aria-hidden />
          Print
        </Button>
      </div>
      <div id="portfolio-print" className="space-y-3">
        <h2 className="text-lg font-semibold">{subjectName ? `Portfolio: ${subjectName}` : "Portfolio"}</h2>
        <MarkdownContent content={body} layout="cards" listen={false} />
      </div>
    </div>
  );
}
