"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a round of ten sounds with a summary and next steps; desktop shows the question beside this round's progress and the 7-day trend; a semitone ruler after each answer; keys 1 to 9 answer and Space plays or goes on; an empty state with a real example.
/** Plays two notes or a chord with Web Audio; you name it. Nothing leaves the browser. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { Ear, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/features/common/components/states";
import { EAR_MODES, HOOKS, makeQuestion, midiToFrequency, noteName, type Choice, type EarQuestion } from "../lib/music";
import { tone, useAudio } from "./audio";
import { rowsFor, weakest, weekTrend } from "../lib/results";
import { ROUND_SIZE, choiceForKey, semitoneSpan, summariseRound, type RoundAnswer } from "../lib/ear-round";
import { Choices } from "./Choices";
import { useResults, type History } from "./results";

type Phase = "idle" | "round" | "done";

export function EarTrainer({ history, initialMode }: { history: History; initialMode?: string }) {
  const audio = useAudio();
  const results = useResults(history);
  const [modeId, setModeId] = useState((EAR_MODES.find((item) => item.id === initialMode) ?? EAR_MODES[0]).id);
  const [phase, setPhase] = useState<Phase>("idle");
  const [question, setQuestion] = useState<EarQuestion | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<RoundAnswer[]>([]);
  const [error, setError] = useState("");
  const mode = EAR_MODES.find((item) => item.id === modeId)!;

  const prefix = `ear.${mode.id}`;
  const weak = weakest(results.rows, prefix);
  const modeRows = rowsFor(results.rows, prefix);
  const trend = weekTrend(modeRows, results.today);
  const todayCount = modeRows.filter((row) => row.day === results.today).reduce((sum, row) => sum + row.total, 0);
  const answered = answers.length;
  const roundFull = answered >= ROUND_SIZE;
  const revealed = phase === "round" && question !== null && picked !== null;
  const summary = summariseRound(answers);

  const play = (root: number, choice: number) => {
    const context = audio();
    if (!context) return setError("This browser cannot play sound.");
    const start = context.currentTime + 0.05;
    mode.choices[choice].steps.forEach((step, i) => {
      tone(context, midiToFrequency(root + step), start + (mode.together ? 0 : i * 0.7), mode.together ? 1.6 : 0.65, mode.together ? 0.15 : 0.25);
    });
  };

  /** Plays one choice from the question's root: the question sound, or a choice the person is comparing. */
  const hear = (choice: number) => {
    if (question) play(question.root, choice);
  };

  const ask = (previous: EarQuestion | null) => {
    const fresh = makeQuestion(mode, Math.random, previous ?? undefined, weak);
    setQuestion(fresh);
    setPicked(null);
    play(fresh.root, fresh.answer);
  };

  const begin = () => {
    setError("");
    setAnswers([]);
    setPhase("round");
    ask(null);
  };

  const goOn = () => {
    if (roundFull) return setPhase("done");
    ask(question);
  };

  const answer = (choice: number) => {
    if (phase !== "round" || !question || picked !== null) return;
    const correct = choice === question.answer;
    const label = mode.choices[question.answer].label;
    setPicked(choice);
    setAnswers((old) => [...old, { label, correct }]);
    results.save({ activity: `${prefix}.${label}`, correct: correct ? 1 : 0, total: 1 });
  };

  const changeMode = (id: string) => {
    setModeId(id);
    setPhase("idle");
    setQuestion(null);
    setPicked(null);
    setAnswers([]);
    setError("");
  };

  // Keys: 1 to 9 answer, Space plays again or goes on. Typing fields are ignored; Space only acts when no button has focus, so it never fires twice.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      const index = choiceForKey(event.key, mode.choices.length);
      if (index !== null) {
        if (phase === "round" && question && picked === null) {
          event.preventDefault();
          answer(index);
        }
        return;
      }
      if (event.key === " " && (target === null || target === document.body)) {
        if (phase === "idle") {
          event.preventDefault();
          begin();
        } else if (phase === "round" && question) {
          event.preventDefault();
          if (picked === null) hear(question.answer);
          else goOn();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const right = revealed && picked === question?.answer;
  const trendText = results.unread
    ? "Your earlier results could not be loaded."
    : trend.now === null
      ? trend.before === null
        ? null
        : `Nothing yet this week. The week before: ${trend.before}%.`
      : `Last 7 days: ${trend.now}%.${trend.before === null ? "" : ` The 7 days before: ${trend.before}%.`}`;

  return (
    <div className="space-y-4">
      <Choices label="Practise" value={modeId} options={EAR_MODES.map((item) => ({ value: item.id, label: item.name }))} onChange={changeMode} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
        <section aria-label={phase === "done" ? "Round result" : "Question"} className="min-w-0 space-y-4 rounded-xl border bg-card p-4 sm:p-5">
          {phase === "done" ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Round of {ROUND_SIZE} done</p>
              <p className="text-3xl font-bold tabular-nums">
                {summary.right} of {summary.total} right
              </p>
              {summary.misses.length > 0 ? (
                <div className="space-y-2 text-sm">
                  <p className="font-medium">Missed this round</p>
                  <ul className="flex flex-wrap gap-2">
                    {summary.misses.map((miss) => (
                      <li key={miss.label} className="rounded-lg border px-3 py-1">
                        {miss.label}
                        {miss.count > 1 ? ` × ${miss.count}` : ""}
                      </li>
                    ))}
                  </ul>
                  <p className="text-muted-foreground">The sounds you missed come up more often next round.</p>
                </div>
              ) : (
                <p className="text-sm">No misses this round.</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button className="h-12 sm:h-12" onClick={begin}>
                  <Play aria-hidden="true" />
                  Start another round
                </Button>
                <Link href="/create/studio/music" className="inline-flex h-12 items-center rounded-lg border bg-card px-4 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
                  Back to the music plan
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                {phase === "round" && <p className="text-sm text-muted-foreground">Sound {revealed ? answered : answered + 1} of {ROUND_SIZE}</p>}
                <p className="font-medium">{mode.question}</p>
                {phase === "idle" && <p className="text-sm text-muted-foreground">Ten sounds make a round. The first one plays as soon as you start.</p>}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {phase === "idle" ? (
                  <Button className="h-12 sm:h-12" onClick={begin}>
                    <Play aria-hidden="true" />
                    Start a round of {ROUND_SIZE}
                  </Button>
                ) : revealed ? (
                  <Button className="h-12 sm:h-12" onClick={goOn}>
                    <Play aria-hidden="true" />
                    {roundFull ? "See the round result" : "Next sound"}
                  </Button>
                ) : (
                  <Button className="h-12 sm:h-12" variant="outline" onClick={() => hear(question!.answer)}>
                    <Play aria-hidden="true" />
                    Play again
                  </Button>
                )}
              </div>

              <div role="group" aria-label="Your answer" className={`grid gap-2 ${mode.choices.length <= 3 ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-3"}`}>
                {mode.choices.map((choice, i) => {
                  const isAnswer = revealed && i === question?.answer;
                  const disabled = phase !== "round" || (revealed && i !== question?.answer && i !== picked);
                  return (
                    <Button
                      key={choice.label}
                      variant="outline"
                      className={`h-12 justify-start gap-2 sm:h-12 ${isAnswer ? "border-2 border-primary font-bold" : ""}`}
                      disabled={disabled}
                      onClick={() => (revealed ? hear(i) : answer(i))}
                    >
                      <kbd aria-hidden="true" className="hidden rounded border px-1 text-xs text-muted-foreground lg:inline">
                        {i + 1}
                      </kbd>
                      <span className="min-w-0">
                        {revealed && i === question?.answer ? "✓ " : revealed && i === picked ? "✗ " : ""}
                        {choice.label}
                      </span>
                    </Button>
                  );
                })}
              </div>
              {phase === "round" && <p className="hidden text-xs text-muted-foreground lg:block">Keys 1 to {mode.choices.length} answer. Space plays again, or goes on after an answer.</p>}

              <p role="status" className="text-sm">
                {revealed && question
                  ? `${right ? "Yes" : "Not quite"}: it was ${mode.choices[question.answer].label}, starting on ${noteName(question.root)}.${right ? "" : " Press the two marked answers to hear the difference."}`
                  : ""}
              </p>
              {revealed && question && <Gap choice={mode.choices[question.answer]} together={mode.together} root={question.root} />}
            </>
          )}
        </section>

        <aside aria-label="This round" className="min-w-0 space-y-4 rounded-xl border bg-card p-4">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">This round</span>
              <span className="tabular-nums text-muted-foreground">
                {answered} of {ROUND_SIZE}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Round progress"
              aria-valuemin={0}
              aria-valuemax={ROUND_SIZE}
              aria-valuenow={answered}
              aria-valuetext={`${answered} of ${ROUND_SIZE} answered`}
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full rounded-full bg-primary motion-safe:transition-[width]" style={{ width: `${(answered / ROUND_SIZE) * 100}%` }} />
            </div>
            <p className="text-sm">{answered ? `${summary.right} right so far` : "No answers yet"}</p>
          </div>

          <div className="space-y-1 text-sm">
            {trendText && <p className="text-muted-foreground">{trendText}</p>}
            <p className="text-muted-foreground">Today in this practise: {todayCount} {todayCount === 1 ? "answer" : "answers"}.</p>
            {weak.length > 0 && <p>You miss {weak.join(" and ")} most, so they come up more often.</p>}
            {results.failed && (
              <p role="alert" className="text-destructive">
                Your last result was not saved. You can keep practising.
              </p>
            )}
          </div>

          {!results.unread && modeRows.length === 0 && answered === 0 && (
            <EmptyState icon={Ear} title="No answers in this practise yet">
              Example: two notes 7 semitones apart make a Perfect 5th, the start of {HOOKS["Perfect 5th"]}.
            </EmptyState>
          )}

          <details key={mode.id} className="rounded-lg border p-3">
            <summary className="min-h-11 cursor-pointer content-center text-sm font-medium">Meet the sounds first</summary>
            <ul className="space-y-2 pt-2">
              {mode.choices.map((choice, i) => (
                <li key={choice.label} className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" className="h-11 sm:h-11" onClick={() => play(60, i)}>
                    <Play aria-hidden="true" />
                    {choice.label}
                  </Button>
                  {!mode.together && mode.id !== "direction" && HOOKS[choice.label] && (
                    <span className="text-sm text-muted-foreground">Think of {HOOKS[choice.label]}</span>
                  )}
                </li>
              ))}
            </ul>
          </details>
        </aside>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** The gap between the two notes, drawn on a 13-step ruler (one octave) and also in words. Chords list their notes. */
function Gap({ choice, together, root }: { choice: Choice; together: boolean; root: number }) {
  if (together) {
    return <p className="text-sm">Notes: {choice.steps.map((step) => noteName(root + step)).join(" · ")}</p>;
  }
  const span = semitoneSpan(choice);
  const gap = Math.abs(span);
  const words = span === 0 ? "The same note twice." : `${gap} semitone${gap === 1 ? "" : "s"} ${span > 0 ? "up" : "down"}.`;
  return (
    <div className="space-y-1 text-sm">
      <div aria-hidden="true" className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-0.5">
        {Array.from({ length: 13 }, (_, i) => (
          <span key={i} className={`h-3 rounded-sm ${i <= gap ? "bg-primary" : "bg-muted"}`} />
        ))}
      </div>
      <p>{words}</p>
    </div>
  );
}
