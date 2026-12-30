/** End of a round: score, what moved, what was missed, and what to do next. */
import { Button } from "@/components/ui/button";
import type { MathsProgress } from "../lib/progress";
import { ROUND, type Mode, type Round } from "../lib/round";
import { MATHS_LEVELS, TOPIC_INFO, TOPICS, type Topic } from "../lib/topics";
import { DataChart } from "./DataChart";
import { LevelBar } from "./LevelBar";
import { focusOnMount } from "./QuestionCard";

export interface Summary {
  round: Round;
  /** Progress as it was before this round. */
  before: MathsProgress;
  /** "saved" also covers a round with nothing to record. */
  state: "saving" | "saved" | "failed";
}

interface Props {
  summary: Summary;
  progress: MathsProgress;
  suggestion: Topic;
  onRetry: () => void;
  onStart: (mode: Mode) => void;
  onBack: () => void;
}

export function RoundSummary({ summary, progress, suggestion, onRetry, onStart, onBack }: Props) {
  const { round, before, state } = summary;
  const right = round.answers.filter((a) => a.correct).length;
  const hinted = round.marks.filter(Boolean).length - right - round.marks.filter((mark, i) => mark && round.queue[i].repeat).length;
  const touched = TOPICS.filter((topic) => round.answers.some((a) => a.topic === topic));
  const again: Topic | null = round.mode === "placement" || round.mode === "review" ? null : round.mode;
  const busy = state === "saving";

  return (
    <section className="mx-auto w-full max-w-2xl space-y-4" aria-label="Round summary">
      <div className="space-y-1">
        <h2 ref={focusOnMount} tabIndex={-1} className="text-xl font-bold outline-none">
          {round.answers.length ? `Done: ${right} of ${round.answers.length} right.` : "Done. That round was practice."}
        </h2>
        <p role="status" className="text-sm text-muted-foreground">
          {busy ? "Saving your answers…" : state === "saved" && round.answers.length ? "Saved." : ""}
          {hinted > 0 ? ` ${hinted} right with a hint, not counted.` : ""}
        </p>
      </div>
      {state === "failed" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 p-3 text-sm text-destructive">
          This round could not be saved. Your answers are still here.
          <Button variant="outline" className="h-11 sm:h-11" onClick={onRetry}>
            Try saving again
          </Button>
        </div>
      )}

      {state === "saved" && touched.length > 0 && (
        <ul className="divide-y rounded-xl border bg-card">
          {touched.map((topic) => {
            const from = before.topics[topic];
            const to = progress.topics[topic].level;
            const moved = round.mode === "placement" ? `Starts at level ${to}` : to > from.level ? `Up to level ${to}` : to < from.level ? `Back to level ${to} for now` : `Level ${to} of ${MATHS_LEVELS}`;
            return (
              <li key={topic} className="flex items-center gap-3 px-4 py-2 text-sm">
                <LevelBar level={to} />
                <span className="min-w-0 flex-1 font-medium">{TOPIC_INFO[topic].title}</span>
                <span className="text-right text-muted-foreground">{moved}</span>
              </li>
            );
          })}
        </ul>
      )}

      {round.missed.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold">Worth another look</h3>
          <p className="text-sm text-muted-foreground">
            {round.mode === "placement" ? "These come back for review." : "The kinds you missed come back for review."}
          </p>
          {round.missed.map((m, i) => (
            <details key={i} className="rounded-xl border bg-card px-4">
              <summary className="min-h-11 cursor-pointer rounded py-3 text-sm focus-visible:ring-2 focus-visible:ring-ring">
                {m.prompt} <span className="text-muted-foreground">You typed {m.typed}.</span>
              </summary>
              <div className="space-y-2 pb-3 text-sm">
                {m.data && <DataChart lines={m.data} />}
                <p>
                  The answer is <span className="font-semibold">{m.answer}</span>.
                </p>
                <ol className="list-inside list-decimal text-muted-foreground">
                  {m.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </details>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button className="h-11 sm:h-11" disabled={busy} onClick={() => onStart(again ?? suggestion)}>
          {again ? `${ROUND} more on this topic` : `Practise ${TOPIC_INFO[suggestion].title.toLowerCase()}`}
        </Button>
        {again && again !== suggestion && (
          <Button variant="outline" className="h-11 sm:h-11" disabled={busy} onClick={() => onStart(suggestion)}>
            Switch to {TOPIC_INFO[suggestion].title.toLowerCase()}
          </Button>
        )}
        <Button variant="outline" className="h-11 sm:h-11" disabled={busy} onClick={onBack}>
          All topics
        </Button>
      </div>
    </section>
  );
}
