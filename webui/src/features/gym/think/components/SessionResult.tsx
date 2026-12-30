/** The end of a set: score, level changes, the missed questions to look back at, and where to go next. */
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DRILLS, SKILL_NAMES, type DrillId } from "../lib/drills";
import { levelChange, suggestSkill } from "../lib/hub";
import type { Progress } from "../lib/progress";
import { seconds, type Answered, type SpeedRow } from "../lib/speed";
import type { Question, Skill, TimedKind } from "../lib/types";
import { FigureView } from "./FigureView";
import { focusOnMount } from "./QuestionParts";

export interface Missed {
  question: Question;
  /** Picked option, or null for typed answers. */
  chosen: number | null;
  typed?: string;
}

export interface Finished {
  results: Answered[];
  rows: SpeedRow[];
  missed: Missed[];
  before: Progress;
}

const TIMED_NAMES: Record<TimedKind, string> = { maths: "Mental maths", estimate: "Estimates", spot: "Spotting letters" };

/** Accuracy first, then time: a time is never shown on its own. */
function SpeedSummary({ rows }: { rows: SpeedRow[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.kind} className="text-sm">
          <span className="font-medium">{TIMED_NAMES[row.kind]}:</span> {row.right} of {row.total} right
          {row.medianMs === null
            ? ". No time shown without a right answer."
            : `, median ${seconds(row.medianMs)} per right answer${row.usualMs === null ? "." : ` (your usual: ${seconds(row.usualMs)}).`}`}
        </li>
      ))}
    </ul>
  );
}

function Answer({ label, question, index, typed }: { label: string; question: Question; index: number | null; typed?: string }) {
  const option = index === null ? undefined : question.options[index];
  return (
    <div className="min-w-0 space-y-1 rounded-lg border p-2 text-center">
      <p className="text-xs text-muted-foreground">{label}</p>
      {option?.figure ? <FigureView figure={option.figure} /> : <p className="break-words font-medium">{option?.text ?? typed}</p>}
    </div>
  );
}

export function SessionResult({ drill, done, progress, onAgain }: { drill: DrillId; done: Finished; progress: Progress; onAgain: () => void }) {
  const { results, rows, missed, before } = done;
  const skills: readonly Skill[] = DRILLS[drill].skills;
  const next = suggestSkill(progress, drill === "daily" ? [] : skills);
  const nextDrill = next && (Object.keys(DRILLS) as DrillId[]).find((id) => id !== "daily" && (DRILLS[id].skills as readonly Skill[]).includes(next));
  return (
    <div className="space-y-3 border-b border-border pb-4">
      <div ref={focusOnMount} tabIndex={-1} className="space-y-2 outline-none">
        <p className="text-2xl font-bold">
          Done: {results.filter((r) => r.correct).length} of {results.length} right.
        </p>
        <ul className="text-sm text-muted-foreground">
          {skills.map((skill) => (
            <li key={skill}>
              {SKILL_NAMES[skill]}: {levelChange(before[skill].level, progress[skill].level)}.
            </li>
          ))}
        </ul>
        {rows.length > 0 && <SpeedSummary rows={rows} />}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button className="h-11 w-full sm:w-auto" onClick={onAgain}>
          Go again
        </Button>
        {nextDrill && (
          <Button asChild variant="outline" className="h-11">
            <Link href={DRILLS[nextDrill].href}>Practise {DRILLS[nextDrill].title} next</Link>
          </Button>
        )}
        <Button asChild variant="ghost" className="h-11">
          <Link href="/think">All drills</Link>
        </Button>
      </div>
      {missed.length > 0 && (
        <details className="rounded-lg border">
          <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Look back at the {missed.length === 1 ? "one you missed" : `${missed.length} you missed`}
          </summary>
          <ol className="divide-y divide-border border-t">
            {missed.map(({ question, chosen, typed }, i) => (
              <li key={i} className="space-y-2 p-3">
                <p className="font-medium">{question.prompt}</p>
                {question.study && (
                  <div>
                    <p className="text-xs text-muted-foreground">You were shown</p>
                    <FigureView figure={question.study.figure} />
                  </div>
                )}
                {question.figure && <FigureView figure={question.figure} />}
                <div className="grid grid-cols-2 gap-2">
                  <Answer label="You answered" question={question} index={chosen} typed={typed} />
                  <Answer label="Right answer" question={question} index={question.recall === undefined ? question.answer : null} typed={question.recall} />
                </div>
                <p className="text-sm text-muted-foreground">{question.explain}</p>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
