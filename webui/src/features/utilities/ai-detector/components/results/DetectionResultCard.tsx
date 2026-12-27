/** One estimate: score, verdict, reason, and the patterns and suggestions behind it. */
"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { AIDetectionResponse } from "../../types";
import { ScoreBar } from "./ScoreBar";
import { VERDICT_STYLES } from "./verdict";

function Note({ content }: { content: string }) {
  return <MarkdownContent content={content} enableMath={false} listen={false} layout="prose" size="compact" />;
}

function NoteList({ title, items, open }: { title: string; items: string[]; open: boolean }) {
  if (items.length === 0) return null;
  return (
    <details open={open} className="rounded-lg border border-border">
      <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {title} ({items.length})
      </summary>
      <ul className="space-y-1.5 px-3 pb-3">
        {items.map((item, index) => (
          <li key={index} className="rounded-md bg-muted/40 px-3 py-2">
            <Note content={item} />
          </li>
        ))}
      </ul>
    </details>
  );
}

interface DetectionResultCardProps {
  title: string;
  result: AIDetectionResponse;
  /** Show the flagged patterns opened (first result). */
  detailsOpen?: boolean;
}

export function DetectionResultCard({ title, result, detailsOpen = false }: DetectionResultCardProps) {
  const verdict = VERDICT_STYLES[result.verdict];

  return (
    <Card className="max-sm:py-0">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{title}</h2>
          <Badge variant="outline" className={verdict.className}>
            {verdict.label}
          </Badge>
        </div>
        <div className="space-y-1.5">
          <ScoreBar value={result.ai_score} label="AI-like score" />
          <p className="text-xs text-muted-foreground">
            An AI model&rsquo;s guess, not proof. It can flag human writing and miss AI writing, so
            don&rsquo;t use it to accuse anyone.
          </p>
        </div>
        <Note content={result.reason} />
        <NoteList title="Flagged patterns" items={result.flagged_patterns} open={detailsOpen} />
        <NoteList title="Suggested changes" items={result.suggested_changes} open={false} />
      </CardContent>
    </Card>
  );
}
