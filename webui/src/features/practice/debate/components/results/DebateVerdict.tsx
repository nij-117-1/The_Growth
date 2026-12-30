// src/features/practice/debate/components/results/DebateVerdict.tsx
/**
 * The judge's verdict for a completed debate. Copy and download are on the board, with the
 * transcript.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ThumbsDown, ThumbsUp, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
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

  const scores = [
    { side: "pro" as const, score: verdict.pro_score },
    { side: "con" as const, score: verdict.con_score },
  ];

  return (
    <Card className="overflow-hidden py-0">
      <CardContent className="p-0">
        <div className="space-y-4 border-b bg-primary/5 p-4 text-center sm:p-5">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Judge&apos;s verdict</p>
            <h2 className="flex items-center justify-center gap-2 text-2xl font-bold tracking-tight">
              <Trophy className="h-6 w-6 text-primary" aria-hidden />
              {verdictTitle(verdict, userSide)}
            </h2>
          </div>
          <dl className="mx-auto grid max-w-md grid-cols-2 gap-4">
            {scores.map(({ side, score }) => {
              const won = verdict.winner === side || verdict.winner === "tie";
              return (
                <div key={side} className="space-y-1.5">
                  <dt className="text-xs font-medium text-muted-foreground">
                    {SIDE_NAME[side]}
                    {userSide === side && " (you)"}
                  </dt>
                  <dd className={cn("text-4xl font-bold tabular-nums leading-none", !won && "text-muted-foreground")}>
                    {score}
                    <span className="text-sm font-medium text-muted-foreground">/10</span>
                  </dd>
                  <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className={cn("h-full rounded-full", won ? "bg-primary" : "bg-muted-foreground")} style={{ width: `${score * 10}%` }} />
                  </div>
                </div>
              );
            })}
          </dl>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <MarkdownContent content={verdict.reasoning} size="compact" listen={false} />

          <div className="grid gap-3 sm:grid-cols-2">
            {points.map(({ title, icon: Icon, tone, point }) => (
              <div key={title} className="rounded-lg border p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Icon className={`h-4 w-4 ${tone}`} aria-hidden />
                  {title} · {SIDE_NAME[point.side]}
                </p>
                <MarkdownContent content={point.claim} size="compact" listen={false} className="mt-1" />
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <h3 className="text-xs font-semibold text-muted-foreground">Judge&apos;s notes</h3>
            <MarkdownContent content={verdict.judge_comments} size="compact" listen={false} />
          </div>
          <p className="text-xs text-muted-foreground">AI-generated judgement. Treat it as a second opinion, not a fact check.</p>
        </div>
      </CardContent>
    </Card>
  );
}
