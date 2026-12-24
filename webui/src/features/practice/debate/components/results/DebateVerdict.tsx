// src/features/practice/debate/components/results/DebateVerdict.tsx
/**
 * The judge's verdict for a completed debate. Copy and download are on the board, with the
 * transcript.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ThumbsDown, ThumbsUp, Trophy } from "lucide-react";
import { SIDE_NAME } from "../../lib/options";
import type { JudgeResponse, UserSide } from "../../types";

export function verdictTitle(verdict: JudgeResponse, userSide: UserSide): string {
  if (verdict.winner === "tie") return "It's a draw";
  if (userSide === "both") return `${SIDE_NAME[verdict.winner]} wins`;
  return verdict.winner === userSide ? "You won" : "The opponent won";
}

export function DebateVerdict({ verdict, userSide }: { verdict: JudgeResponse; userSide: UserSide }) {
  const points = [
    { title: "Strongest argument", icon: ThumbsUp, tone: "text-success", point: verdict.strongest_argument },
    { title: "Weakest argument", icon: ThumbsDown, tone: "text-destructive", point: verdict.weakest_argument },
  ];

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Trophy className="h-5 w-5 text-primary" aria-hidden />
            {verdictTitle(verdict, userSide)}
          </h2>
          <p className="text-sm font-semibold tabular-nums">
            For {verdict.pro_score}/10 <span className="text-muted-foreground">·</span> Against {verdict.con_score}/10
          </p>
        </div>

        <MarkdownContent content={verdict.reasoning} listen={false} className="text-sm" />

        <div className="grid gap-3 sm:grid-cols-2">
          {points.map(({ title, icon: Icon, tone, point }) => (
            <div key={title} className="rounded-lg bg-muted/50 p-3 text-sm">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Icon className={`h-4 w-4 ${tone}`} aria-hidden />
                {title} · {SIDE_NAME[point.side]}
              </p>
              <MarkdownContent content={point.claim} listen={false} className="mt-1 text-sm" />
            </div>
          ))}
        </div>

        <MarkdownContent content={verdict.judge_comments} layout="cards" listen={false} className="text-sm" />
        <p className="text-xs text-muted-foreground">AI-generated judgement. Treat it as a second opinion, not a fact check.</p>
      </CardContent>
    </Card>
  );
}
