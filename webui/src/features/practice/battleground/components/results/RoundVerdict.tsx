/** The judge's verdict on the last move: score, damage, critique and a stronger move. */
"use client";

import { Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ListenButton } from "@/features/voice";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { CALL_LABELS, compareCall } from "../../lib/progress";
import type { BattleCall, BattleEvaluation } from "../../types";

const CALL_RESULT = {
  match: "You read it right.",
  over: "The judge rated it lower than you did.",
  under: "It did better than you expected.",
};

function signed(value: number): string {
  return `${value > 0 ? "+" : ""}${value} HP`;
}

interface RoundVerdictProps {
  round: number;
  move: string;
  evaluation: BattleEvaluation;
  /** What the player expected of the move, when they said. */
  call?: BattleCall;
}

export function RoundVerdict({ round, move, evaluation, call }: RoundVerdictProps) {
  const percent = Math.round(evaluation.score * 100);
  return (
    <Card className="py-0">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">
            Round {round} verdict: <span className="tabular-nums">{percent}%</span>
          </h3>
          <div className="flex flex-wrap gap-1.5 text-xs">
            <Badge variant="outline">You {signed(evaluation.hp_delta_user)}</Badge>
            <Badge variant="outline">Opponent {signed(evaluation.hp_delta_opponent)}</Badge>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Judged by AI. Weigh it against your own judgement.</p>
        {call && (
          <p className="text-sm font-medium">
            You called it “{CALL_LABELS[call]}”. {CALL_RESULT[compareCall(call, evaluation.score)]}
          </p>
        )}
        <MarkdownContent content={evaluation.feedback} listen={false} className="text-sm" />
        {evaluation.stronger_move?.trim() && (
          <div className="rounded-lg bg-primary/5 p-3">
            <p className="flex items-center gap-1.5 text-sm font-medium">
              <Lightbulb className="h-4 w-4 text-primary" aria-hidden />A stronger move
            </p>
            <MarkdownContent content={evaluation.stronger_move} listen={false} className="mt-1 text-sm" />
          </div>
        )}
        <Disclosure title="What happened next">
          <MarkdownContent content={evaluation.narrative} listen={false} className="text-sm" />
          <MarkdownContent content={evaluation.battlefield_shift} listen={false} className="text-sm text-muted-foreground" />
          <p className="whitespace-pre-wrap break-words text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Your move: </span>
            {move}
          </p>
        </Disclosure>
        <ListenButton
          text={[evaluation.feedback, evaluation.stronger_move].filter(Boolean).join(" ")}
          label="round feedback"
        />
      </CardContent>
    </Card>
  );
}
