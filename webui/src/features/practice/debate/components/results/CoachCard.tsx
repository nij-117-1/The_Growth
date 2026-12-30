// src/features/practice/debate/components/results/CoachCard.tsx
/** AI coaching on the user's latest typed statement. */
"use client";

import { GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { DebateStatement } from "../../types";

interface CoachCardProps {
  statement: DebateStatement;
  disabled: boolean;
  pending: boolean;
  error: string | null;
  onCoach: (statementId: string) => void;
}

export function CoachCard({ statement, disabled, pending, error, onCoach }: CoachCardProps) {
  const notes = statement.coach;

  return (
    <div className="space-y-2">
      {notes ? (
        <details open className="rounded-xl border bg-card p-3">
          <summary className="flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold lg:min-h-0">
            <GraduationCap className="h-4 w-4 text-primary" aria-hidden />
            Coach on your last argument
            <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground">{notes.rating}/5</span>
          </summary>
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs font-medium text-muted-foreground">Strength</p>
              <MarkdownContent content={notes.strength} size="compact" listen={false} className="mt-0.5" />
            </div>
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs font-medium text-muted-foreground">Weakness</p>
              <MarkdownContent content={notes.weakness} size="compact" listen={false} className="mt-0.5" />
            </div>
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 sm:col-span-2">
              <p className="text-xs font-medium text-foreground">Try adding</p>
              <MarkdownContent content={notes.suggestion} size="compact" listen={false} className="mt-0.5" />
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">AI-generated feedback, saved with the debate.</p>
        </details>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="h-11 gap-1.5 sm:h-11 lg:h-8"
          onClick={() => onCoach(statement.id)}
          disabled={disabled || pending}
        >
          <GraduationCap className="h-4 w-4" aria-hidden />
          {pending ? "Coaching…" : "Coach my last argument"}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
