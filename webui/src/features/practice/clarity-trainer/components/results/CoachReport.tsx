/**
 * Feedback on one attempt, in the order a user needs it: score and whether the point came first,
 * what to cut, a sentence to say instead. Everything else is folded away.
 */
"use client";

import { Check, PencilLine, Scissors, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ListenButton } from "@/features/voice";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import type { EvaluateResponse } from "../../types";
import type { AttemptChange } from "../../lib/compare";

function scoreTone(score: number): string {
  if (score >= 7) return "bg-success";
  if (score >= 4) return "bg-amber-500";
  return "bg-destructive";
}

function Items({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm">
      {items.map((item, index) => (
        <li key={index}>
          <MarkdownContent size="compact" content={item} listen={false} className="text-sm" />
        </li>
      ))}
    </ul>
  );
}

interface CoachReportProps {
  attempt: number;
  /** Every score so far, oldest first. */
  scores: number[];
  evaluation: EvaluateResponse;
  onRevise: () => void;
}

export function CoachReport({ attempt, scores, evaluation, onRevise }: CoachReportProps) {
  const { feedback, analysis } = evaluation;
  const fillers = analysis.filler_words.length;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p>
            <span className="text-3xl font-bold tabular-nums">{feedback.score}</span>
            <span className="text-sm text-muted-foreground"> / 10</span>
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {scores.length > 1 ? `Scores: ${scores.join(" → ")}` : `Attempt ${attempt}`}
          </p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className={cn("h-full rounded-full", scoreTone(feedback.score))} style={{ width: `${feedback.score * 10}%` }} />
        </div>
        <ul className="flex flex-wrap gap-2 text-xs font-medium">
          {analysis.point_first !== undefined && (
            <li
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5",
                analysis.point_first ? "border-success/30 bg-success/10 text-success" : "border-destructive/30 bg-destructive/10 text-destructive",
              )}
            >
              {analysis.point_first ? <Check className="h-3 w-3" aria-hidden /> : <X className="h-3 w-3" aria-hidden />}
              {analysis.point_first ? "Point came first" : "Point came late"}
            </li>
          )}
          <li className="rounded-full border border-border px-2.5 py-0.5">{analysis.word_count} words</li>
          <li className="rounded-full border border-border px-2.5 py-0.5">
            {fillers} filler word{fillers === 1 ? "" : "s"}
          </li>
        </ul>
      </div>

      <MarkdownContent size="compact" content={feedback.coach_message} listen={false} className="text-sm" />

      {feedback.what_to_cut.length > 0 && (
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <Scissors className="h-4 w-4 text-destructive" aria-hidden /> Cut this
          </p>
          <Items items={feedback.what_to_cut} />
        </div>
      )}

      <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
        <p className="text-sm font-semibold">Say it like this</p>
        <MarkdownContent size="compact" content={feedback.rewrite_suggestion} listen={false} className="text-sm" />
        <ListenButton text={feedback.rewrite_suggestion} label="suggestion" className="h-11 sm:h-11 lg:h-8" />
      </div>

      <Button type="button" className="h-11 sm:h-11 w-full gap-2 lg:h-9" onClick={onRevise}>
        <PencilLine className="h-4 w-4" aria-hidden />
        Try again, tighter
      </Button>

      <Disclosure title="What worked and what to add">
        <p className="font-semibold">What worked</p>
        <Items items={feedback.what_worked} />
        {feedback.what_to_add.length > 0 && (
          <>
            <p className="font-semibold">What to add</p>
            <Items items={feedback.what_to_add} />
          </>
        )}
        <p className="font-semibold">Remember</p>
        <MarkdownContent size="compact" content={feedback.one_principle} listen={false} className="text-sm" />
        <ListenButton text={feedback.coach_message} label="coach feedback" className="h-11 sm:h-11 lg:h-8" />
      </Disclosure>

      <p className="text-xs text-muted-foreground">AI feedback. The score is an estimate, not a grade.</p>
    </div>
  );
}

/** What changed since the previous attempt. The score trail is already shown above it. */
export function ChangeSummary({ change }: { change: AttemptChange }) {
  const score = change.scoreDelta === 0 ? "same score" : `${change.scoreDelta > 0 ? "+" : ""}${change.scoreDelta} score`;
  const words =
    change.wordsDelta === 0 ? "same length" : `${Math.abs(change.wordsDelta)} words ${change.wordsDelta < 0 ? "shorter" : "longer"}`;
  return (
    <div className="space-y-1 rounded-lg border border-border p-3 text-sm">
      <p className="font-semibold">
        Since last attempt: {score}, {words}
      </p>
      {change.fillersRemoved.length > 0 && <p>Fillers removed: {change.fillersRemoved.join(", ")}</p>}
      {change.fillersAdded.length > 0 && <p>New fillers: {change.fillersAdded.join(", ")}</p>}
      {change.redundantRemoved > 0 && <p>Repeated phrases removed: {change.redundantRemoved}</p>}
    </div>
  );
}

function ToneBar({ label, value, colorClass }: { label: string; value: number; colorClass: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">{Math.round(value * 100)}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", colorClass)} style={{ width: `${value * 100}%` }} />
      </div>
    </div>
  );
}

export function AnalysisDetails({ evaluation }: { evaluation: EvaluateResponse }) {
  const { analysis } = evaluation;
  return (
    <Disclosure title="Detailed analysis">
      <p className="capitalize">
        {analysis.verbosity} · clarity {analysis.clarity}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <ToneBar label="Goal achievement" value={analysis.goal_achievement} colorClass="bg-success" />
        <ToneBar label="Tone fit" value={analysis.tone_fit} colorClass="bg-primary" />
      </div>
      {analysis.filler_words.length > 0 && (
        <p>
          <span className="font-medium">Filler words:</span> {analysis.filler_words.join(", ")}
        </p>
      )}
      {analysis.redundant_phrases.length > 0 && (
        <p>
          <span className="font-medium">Repeated phrases:</span> {analysis.redundant_phrases.join(", ")}
        </p>
      )}
      <p className="font-medium">The message a listener takes away</p>
      <MarkdownContent size="compact" content={analysis.core_message} listen={false} />
      <MarkdownContent size="compact" content={analysis.scenario_fit_note} listen={false} className="text-xs italic text-muted-foreground" />
    </Disclosure>
  );
}
