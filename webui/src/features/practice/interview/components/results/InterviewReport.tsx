// src/features/practice/interview/components/results/InterviewReport.tsx
/**
 * Final report for a finished interview: scores, areas, and a per-question log with a stronger
 * answer for each question. The finished interview is also saved to its candidate profile, so the
 * history builds up across sessions. Discarding the report is a two-tap action.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import { Check, RotateCcw, Target, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { recordInterviewAction } from "../../actions/profiles";
import { TREND_MIN_ANSWERS } from "../../lib/progress";
import { buildInterviewReport, toInterviewSummary } from "../../lib/report";
import type { InterviewSessionState, PerformanceTrend } from "../../types";
import type { InterviewProfile } from "../../types/profile";

const TREND_META: Record<PerformanceTrend, { label: string; icon: typeof TrendingUp; className: string }> = {
  improving: { label: "Improving", icon: TrendingUp, className: "text-success" },
  stable: { label: "Stable", icon: Minus, className: "text-primary" },
  declining: { label: "Declining", icon: TrendingDown, className: "text-amber-500" },
};

type SaveStatus =
  | { kind: "none" }
  | { kind: "saving" }
  | { kind: "saved"; name: string }
  | { kind: "failed"; message: string };

function ScoreBreakdown({ title, scores }: { title: string; scores: Record<string, number> }) {
  const entries = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return null;
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{title}</p>
      <div className="space-y-1.5">
        {entries.map(([label, score]) => (
          <div key={label} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="min-w-0 break-words text-muted-foreground">{label}</span>
              <span className="font-semibold tabular-nums">{score.toFixed(1)}/10</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.min(100, (score / 10) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SaveLine({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  if (status.kind === "saving") {
    return <p role="status" className="text-xs text-muted-foreground">Saving to your history…</p>;
  }
  if (status.kind === "saved") {
    return (
      <p role="status" className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
        <Check className="h-3.5 w-3.5 text-success" aria-hidden />
        Saved to the history of “{status.name}”.
      </p>
    );
  }
  if (status.kind === "failed") {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <p role="alert" className="text-xs text-destructive">
          {status.message} Copy or download the report before you leave this page.
        </p>
        <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 lg:h-8" onClick={onRetry}>
          Try saving again
        </Button>
      </div>
    );
  }
  return null;
}

interface InterviewReportProps {
  state: InterviewSessionState;
  onRestart: () => void;
  /** Starts a new interview on the same candidate, leaning on these areas. */
  onPracticeWeak: (focus: string) => void;
  /** Passes the updated profile up so its history is shown in the profile list. */
  onProfileUpdated: (profile: InterviewProfile) => void;
  /** Saves the candidate as a profile, for an interview that was started without one. */
  onSaveHistory: () => void;
  savingHistory: boolean;
}

export function InterviewReport({
  state,
  onRestart,
  onPracticeWeak,
  onProfileUpdated,
  onSaveHistory,
  savingHistory,
}: InterviewReportProps) {
  const report = buildInterviewReport(state);
  const trendReady = report.questions_answered >= TREND_MIN_ANSWERS;
  const trend = TREND_META[report.performance_trend];
  const TrendIcon = trend.icon;
  // Weakest answers first. Without a topic below the "weak" line, the lowest one under 7 is offered.
  const lowest = [...report.history].sort((a, b) => a.review.overall_score - b.review.overall_score);
  const weakTopics = report.recommended_next_topics.length
    ? report.recommended_next_topics
    : lowest
        .filter((entry) => entry.review.overall_score < 7 && entry.topic)
        .slice(0, 1)
        .map((entry) => entry.topic);
  const fixes = [...new Set(lowest.map((entry) => entry.review.weaknesses[0]).filter(Boolean))].slice(0, 3);

  const [save, setSave] = useState<SaveStatus>(() =>
    state.profile_id && state.session_history.length ? { kind: "saving" } : { kind: "none" },
  );
  // Records the interview once per session. The server also ignores a repeat by interview id.
  const savedFor = useRef<string | null>(null);

  /** Writes the finished interview to the profile. Used by the first save and by the retry. */
  const persist = useCallback(
    (profileId: string) => {
      const summary = toInterviewSummary(buildInterviewReport(state), state.started_at);
      return recordInterviewAction(profileId, summary).then((result) => {
        if (result.ok) {
          onProfileUpdated(result.data);
          setSave({ kind: "saved", name: result.data.name });
        } else {
          setSave({ kind: "failed", message: result.error });
        }
      });
    },
    [state, onProfileUpdated],
  );

  useEffect(() => {
    const profileId = state.profile_id;
    if (!profileId || !state.session_history.length || savedFor.current === state.started_at) return;
    savedFor.current = state.started_at;
    void persist(profileId);
  }, [persist, state]);

  const retrySave = () => {
    if (!state.profile_id) return;
    setSave({ kind: "saving" });
    void persist(state.profile_id);
  };

  const unsaved = save.kind === "failed";

  // Phones: "See my report" is pressed at the bottom of the last review, so show the report from its top.
  // Does nothing while the result page is hidden.
  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(max-width: 1023.98px)").matches) topRef.current?.scrollIntoView({ block: "start" });
  }, []);

  return (
    <div ref={topRef} className="space-y-4 max-lg:scroll-mt-[var(--sticky-top,var(--navbar-height,4rem))]">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Your interview report</CardTitle>
          <p className="flex flex-wrap items-baseline gap-2">
            <span className="text-3xl font-bold tabular-nums">{report.overall_score.toFixed(1)}</span>
            <span className="text-sm text-muted-foreground">
              out of 10 · {report.questions_answered} of {report.max_questions} questions answered
            </span>
            {trendReady ? (
              <Badge variant="outline" className={`gap-1 ${trend.className}`}>
                <TrendIcon className="h-3.5 w-3.5" aria-hidden />
                {trend.label}
              </Badge>
            ) : null}
          </p>
          <p className="text-xs text-muted-foreground">
            Scores and feedback are AI-generated. Check them before you rely on them.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {fixes.length > 0 ? (
            <div>
              <h3 className="mb-1 text-sm font-semibold">Work on these next</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {fixes.map((fix) => (
                  <li key={fix}>
                    <MarkdownContent content={fix} listen={false} size="compact" />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {weakTopics.length > 0 ? (
            <Button
              type="button"
              className="h-11 sm:h-11 w-full gap-1.5 sm:w-auto lg:h-9"
              disabled={save.kind === "saving" || unsaved}
              onClick={() =>
                onPracticeWeak(
                  `Focus on these weak areas: ${weakTopics.join(", ")}. Ask about them from a different angle than earlier questions.`,
                )
              }
            >
              <Target className="h-4 w-4" aria-hidden />
              Practise my weak areas
            </Button>
          ) : null}
          {report.history.length > 0 ? (
            <Disclosure title="Scores by topic and question type" className="max-lg:[&>summary]:min-h-11">
              <ScoreBreakdown title="Topics" scores={report.topic_scores} />
              <ScoreBreakdown title="Question types" scores={report.type_scores} />
            </Disclosure>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Every question</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {report.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No questions were answered.</p>
          ) : (
            report.history.map((entry, index) => (
              <Disclosure
                className="max-lg:[&>summary]:min-h-11"
                key={`${entry.question}-${index}`}
                title={
                  <span className="flex items-center justify-between gap-3 py-2">
                    <span className="line-clamp-2 min-w-0 break-words">
                      {index + 1}. {entry.question}
                    </span>
                    <Badge variant="secondary" className="shrink-0 tabular-nums">
                      {entry.review.overall_score.toFixed(1)}/10
                    </Badge>
                  </span>
                }
              >
                <MarkdownContent content={entry.question} listen={false} size="compact" />
                <div>
                  <p className="font-medium">Your answer</p>
                  <p className="whitespace-pre-wrap break-words text-muted-foreground">{entry.answer}</p>
                </div>
                {entry.review.weaknesses.length > 0 ? (
                  <div>
                    <p className="font-medium">To improve</p>
                    <ul className="list-disc pl-5">
                      {entry.review.weaknesses.map((item) => (
                        <li key={item}>
                          <MarkdownContent content={item} listen={false} size="compact" />
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {entry.review.improved_answer ? (
                  <div className="rounded-lg border border-success/30 bg-success/10 p-3">
                    <p className="mb-1 font-medium">A stronger answer</p>
                    <MarkdownContent content={entry.review.improved_answer} listen={false} size="compact" />
                  </div>
                ) : null}
              </Disclosure>
            ))
          )}
        </CardContent>
      </Card>

      {!state.profile_id && report.history.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3">
          <p className="text-sm text-muted-foreground">Keep this score and compare it with your next try.</p>
          <Button type="button" variant="outline" className="h-11 sm:h-11 lg:h-8" disabled={savingHistory} onClick={onSaveHistory}>
            {savingHistory ? "Saving…" : "Save to my history"}
          </Button>
        </div>
      ) : null}
      <SaveLine status={save} onRetry={retrySave} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <ResultActions
          filename="interview-report"
          getText={() =>
            [
              `# Interview report — ${report.overall_score.toFixed(1)}/10 (${trendReady ? trend.label : "not enough data yet"})`,
              `${report.questions_answered}/${report.max_questions} questions answered`,
              `**Strong areas:** ${report.strong_areas.join(", ") || "none"}`,
              `**Weak areas:** ${report.weak_areas.join(", ") || "none"}`,
              `**Practice these next:** ${weakTopics.join(", ") || "none"}`,
              "## Question log",
              ...report.history.map(
                (e, i) =>
                  `${i + 1}. **${e.question}** (${e.review.overall_score.toFixed(1)}/10, ${e.topic})\n\n   Your answer: ${e.answer}` +
                  (e.review.weaknesses.length ? `\n\n   To improve: ${e.review.weaknesses.join("; ")}` : "") +
                  (e.review.improved_answer ? `\n\n   A stronger answer: ${e.review.improved_answer}` : "")
              ),
            ].join("\n\n")
          }
        />
        <p className="text-sm">
          Away from the screen: ask one person who does this job for 15 minutes, and ask what a strong answer sounds like to them.
        </p>
        <div className="flex flex-wrap gap-2">
          <TwoTapButton
            label="New interview"
            armedLabel={unsaved ? "Tap again to discard the unsaved report" : "Tap again to close this report"}
            icon={<RotateCcw className="h-4 w-4" />}
            variant="outline"
            className="h-auto min-h-11 shrink gap-1.5 whitespace-normal lg:h-8 lg:min-h-0 lg:shrink-0 lg:whitespace-nowrap"
            onConfirm={onRestart}
          />
        </div>
      </div>
    </div>
  );
}
