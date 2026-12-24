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
import { difficultyLabels, recommendationLabels } from "../../lib/options";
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

function ChipList({ items, tone }: { items: string[]; tone: "good" | "bad" | "info" }) {
  const styles = {
    good: "border-success/30 bg-success/10 text-success",
    bad: "border-amber-500/30 bg-amber-500/10 text-amber-600",
    info: "border-primary/30 bg-primary/10 text-primary",
  } as const;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.length === 0 ? (
        <span className="text-sm text-muted-foreground">None recorded.</span>
      ) : (
        items.map((item) => (
          <Badge key={item} variant="outline" className={styles[tone]}>
            {item}
          </Badge>
        ))
      )}
    </div>
  );
}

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
    return <p role="status" className="text-xs text-muted-foreground">Saving to the candidate&apos;s profile…</p>;
  }
  if (status.kind === "saved") {
    return (
      <p role="status" className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
        <Check className="h-3.5 w-3.5 text-success" aria-hidden />
        Saved to {status.name}&apos;s history.
      </p>
    );
  }
  if (status.kind === "failed") {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <p role="alert" className="text-xs text-destructive">
          {status.message} Copy or download the report before you leave this page.
        </p>
        <Button type="button" variant="outline" size="sm" className="h-11 sm:h-8" onClick={onRetry}>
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
}

export function InterviewReport({ state, onRestart, onPracticeWeak, onProfileUpdated }: InterviewReportProps) {
  const report = buildInterviewReport(state);
  const trendReady = report.questions_answered >= TREND_MIN_ANSWERS;
  const trend = TREND_META[report.performance_trend];
  const TrendIcon = trendReady ? trend.icon : Minus;
  const weakTopics = report.recommended_next_topics.length ? report.recommended_next_topics : report.weak_areas;

  const [save, setSave] = useState<SaveStatus>(() =>
    state.profile_id ? { kind: "saving" } : { kind: "none" },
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
    if (!profileId || savedFor.current === state.started_at) return;
    savedFor.current = state.started_at;
    void persist(profileId);
  }, [persist, state]);

  const retrySave = () => {
    if (!state.profile_id) return;
    setSave({ kind: "saving" });
    void persist(state.profile_id);
  };

  const unsaved = save.kind === "failed";

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Final score</p>
              <p className="text-3xl font-bold tabular-nums">
                {report.overall_score.toFixed(1)}
                <span className="text-sm font-normal text-muted-foreground">/10</span>
              </p>
            </div>
            <div className="space-y-1 text-sm text-muted-foreground">
              <p>
                {report.questions_answered}/{report.max_questions} questions answered
              </p>
              <p>
                Started {new Date(report.started_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                {" · "}Finished {new Date(report.finished_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
            <Badge
              variant="outline"
              className={`ml-auto gap-1 ${trendReady ? trend.className : "text-muted-foreground"}`}
            >
              <TrendIcon className="h-3.5 w-3.5" />
              {trendReady ? trend.label : "Not enough data yet"}
            </Badge>
          </div>
          <p className="pt-2 text-xs text-muted-foreground">
            Scores and feedback are AI-generated. Check them before you rely on them.
          </p>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <ScoreBreakdown title="Topic scores" scores={report.topic_scores} />
          <ScoreBreakdown title="Question type scores" scores={report.type_scores} />
          <div>
            <p className="mb-1.5 text-sm font-medium">Strong areas</p>
            <ChipList items={report.strong_areas} tone="good" />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium">Weak areas</p>
            <ChipList items={report.weak_areas} tone="bad" />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium">Topics covered</p>
            <ChipList items={report.topics_covered} tone="info" />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium">Practice these next</p>
            <ChipList items={weakTopics} tone="info" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Question log</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {report.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No questions were answered.</p>
          ) : (
            report.history.map((entry, index) => (
              <Disclosure
                key={`${entry.question}-${index}`}
                title={
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0 break-words">
                      {index + 1}. {entry.question}
                    </span>
                    <Badge variant="secondary" className="shrink-0 tabular-nums">
                      {entry.review.overall_score.toFixed(1)}/10
                    </Badge>
                  </span>
                }
              >
                <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                  <Badge variant="outline">{entry.topic}</Badge>
                  <Badge variant="outline">{difficultyLabels[entry.difficulty] ?? entry.difficulty}</Badge>
                  <Badge variant="outline">
                    {recommendationLabels[entry.review.recommendation] ?? entry.review.recommendation}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Your answer</p>
                  <p className="break-words leading-relaxed text-muted-foreground">{entry.answer}</p>
                </div>
                {entry.review.weaknesses.length > 0 ? (
                  <div className="space-y-1 text-muted-foreground">
                    <p className="font-medium text-foreground">To improve:</p>
                    <MarkdownContent content={entry.review.weaknesses.join("; ")} listen={false} className="text-sm text-muted-foreground" />
                  </div>
                ) : null}
                {entry.review.improved_answer ? (
                  <div className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm leading-relaxed">
                    <p className="mb-1 font-medium text-success">A stronger answer</p>
                    <MarkdownContent content={entry.review.improved_answer} listen={false} className="text-foreground/85" />
                  </div>
                ) : null}
              </Disclosure>
            ))
          )}
        </CardContent>
      </Card>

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
        <div className="flex flex-wrap gap-2">
          {weakTopics.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              className="h-11 gap-1.5 sm:h-8"
              disabled={save.kind === "saving" || unsaved}
              onClick={() =>
                onPracticeWeak(
                  `Focus on these weak areas: ${weakTopics.join(", ")}. Ask about them from a different angle than earlier questions.`,
                )
              }
            >
              <Target className="h-4 w-4" />
              Practice weak areas
            </Button>
          ) : null}
          <TwoTapButton
            label="New interview"
            armedLabel={unsaved ? "Tap again to discard the unsaved report" : "Tap again to close this report"}
            icon={<RotateCcw className="h-4 w-4" />}
            variant="outline"
            className="h-11 gap-1.5 sm:h-8"
            onConfirm={onRestart}
          />
        </div>
      </div>
    </div>
  );
}
