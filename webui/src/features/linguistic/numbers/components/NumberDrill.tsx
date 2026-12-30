/** Rounds of five. Uses the browser voice only: it is told the language, so digits are read right. */
"use client";

import { useEffect, useId, useState } from "react";
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Level } from "@/features/linguistic/language-profiles/types";
import { recordMistakeAction, recordPracticeAction } from "@/features/linguistic/memory/actions";
import { speak, stopSpeaking } from "@/features/voice/lib/speaker";
import { EMPTY_ANSWER, isComplete, isRight, type Answer } from "../lib/check";
import { EXAMPLE_ANSWER, exampleValue, makeValue, spokenText, type Kind, type Value } from "../lib/values";
import { roundMisses, roundRight, roundSteps, type Outcome, type Step } from "../lib/round";
import { useVoice } from "./useVoice";

const ROUND = 5;
const HINTS: Record<Kind, string> = {
  number: "Type the number in digits, for example 42.",
  price: "Type the amount in digits, for example 350.",
  time: "Type the time, for example 15:30 or 3:30 pm.",
  date: "Choose the month and type the day.",
  phone: "Type all the digits you hear.",
};
const STEP_CLASS: Record<Step, string> = {
  right: "bg-success",
  wrong: "bg-destructive",
  current: "bg-primary",
  todo: "bg-muted",
};
const STEP_LABEL: Record<Step, string> = { right: "right", wrong: "not right", current: "this question", todo: "not asked yet" };

interface Props {
  kind: Kind;
  level: Level;
  tag: string;
  language: string;
  nativeTag: string;
}

export function NumberDrill({ kind, level, tag, language, nativeTag }: Props) {
  const id = useId();
  const voice = useVoice(tag);
  const [value, setValue] = useState<Value | null>(null);
  const [count, setCount] = useState(0);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [answer, setAnswer] = useState<Answer>(EMPTY_ANSWER);
  const [verdict, setVerdict] = useState<boolean | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  const play = (next: Value, rate = 0.9) => void speak(id, spokenText(next, tag), { serverVoice: false, lang: tag, rate });
  const monthName = new Intl.DateTimeFormat(nativeTag, { month: "long", timeZone: "UTC" });

  function ask(number: number) {
    const next = makeValue(kind, level, tag, new Date().getFullYear(), Math.random);
    setValue(next);
    setCount(number);
    setAnswer(EMPTY_ANSWER);
    setVerdict(null);
    play(next);
  }

  function start() {
    setOutcomes([]);
    ask(1);
  }

  if (voice === "missing" || voice === "unsupported") {
    return (
      <p role="alert" className="rounded-lg border border-border bg-card p-4 text-sm">
        This browser has no {language} voice, so the listening drill cannot run. Add a {language} voice in your
        device&apos;s speech or language settings, then reload, or try another browser.
      </p>
    );
  }

  if (!value) {
    const example = spokenText(exampleValue(kind, tag), tag);
    return (
      <div className="space-y-4 rounded-lg border border-border bg-card p-4">
        <div className="space-y-2">
          <p className="text-sm">Five questions. Your browser reads a {language} number aloud, and you type what you heard.</p>
          <div className="flex flex-wrap items-center gap-2 rounded-md bg-muted/50 px-3 py-2">
            <Button type="button" variant="outline" className="h-11 gap-2 bg-card" aria-label={`Hear the example: ${example}`}
              onClick={() => play(exampleValue(kind, tag), 0.9)}>
              <Volume2 className="size-4" aria-hidden /> Hear the example
            </Button>
            <p className="text-sm">Then type <span className="font-medium">{EXAMPLE_ANSWER[kind]}</span>.</p>
          </div>
          <p className="text-xs text-muted-foreground">Read by your browser&apos;s voice. Nothing is sent to an AI model.</p>
        </div>
        <Button type="button" className="h-11 md:h-9" onClick={start}>Start listening</Button>
      </div>
    );
  }

  const written = spokenText(value, tag);
  const done = verdict !== null;
  const right = roundRight(outcomes);
  const steps = roundSteps(outcomes, ROUND, !done);
  const misses = roundMisses(outcomes);

  function typedText(): string {
    if (value?.kind !== "date") return answer.text;
    const month = answer.month ? monthName.format(Date.UTC(2001, Number(answer.month) - 1, 1)) : "";
    return [month, answer.day, answer.year].filter((part) => part.trim() !== "").join(" ");
  }

  function check(event: React.FormEvent) {
    event.preventDefault();
    if (!value || done || !isComplete(value, answer)) return;
    const ok = isRight(value, answer);
    const typed = typedText();
    setVerdict(ok);
    setOutcomes((list) => [...list, { ok, written, typed: typed.slice(0, 500) }]);
    if (count === ROUND) void recordPracticeAction({ activity: "numbers", topic: kind }).catch(() => {});
    if (ok) return;
    // A miss: hear the right answer again, more slowly, and keep the mistake for review.
    play(value, 0.75);
    void recordMistakeAction({ wrong: typed.slice(0, 500), right: written, note: `Heard in ${language} (${kind})`, activity: "numbers" }).catch(() => {});
  }

  const set = (part: Partial<Answer>) => setAnswer((now) => ({ ...now, ...part }));

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-4">
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-medium">Question {count} of {ROUND}</p>
          <p className="text-sm text-muted-foreground">{right} right so far</p>
        </div>
        <ol aria-label="Round progress" className="flex gap-1.5">
          {steps.map((step, index) => (
            <li key={index} className={`h-2 flex-1 rounded-full ${STEP_CLASS[step]}`}>
              <span className="sr-only">Question {index + 1}: {STEP_LABEL[step]}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" className="h-11 gap-2" onClick={() => play(value)}>
          <Volume2 className="size-4" aria-hidden /> Play again
        </Button>
        <Button type="button" variant="ghost" className="h-11" onClick={() => play(value, 0.6)}>Slower</Button>
      </div>
      {voice === "unknown" && <p className="text-xs text-muted-foreground">No sound? Your device may not have a {language} voice.</p>}

      <form key={count} onSubmit={check} className="space-y-3">
        <p className="text-sm" id={`${id}-hint`}>{HINTS[kind]}</p>
        {value.kind === "date" ? (
          <div className="flex flex-wrap gap-2">
            <select aria-label="Month" value={answer.month} disabled={done} onChange={(event) => set({ month: event.target.value })}
              className="h-11 rounded-md border border-border bg-card px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring">
              <option value="">Month</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>{monthName.format(Date.UTC(2001, i, 1))}</option>
              ))}
            </select>
            <Input aria-label="Day" placeholder="Day" inputMode="numeric" className="h-11 w-24" value={answer.day} readOnly={done} onChange={(event) => set({ day: event.target.value })} />
            {value.year !== null && (
              <Input aria-label="Year" placeholder="Year" inputMode="numeric" className="h-11 w-28" value={answer.year} readOnly={done} onChange={(event) => set({ year: event.target.value })} />
            )}
          </div>
        ) : (
          <Input autoFocus aria-label="What you heard" aria-describedby={`${id}-hint`} autoComplete="off" inputMode={kind === "time" ? "text" : "decimal"}
            className="h-11 max-w-xs" value={answer.text} readOnly={done} onChange={(event) => set({ text: event.target.value })} />
        )}
        {!done && (
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" className="h-11 md:h-9" disabled={!isComplete(value, answer)}>Check</Button>
            {!isComplete(value, answer) && <p className="text-xs text-muted-foreground">Type your answer to check it.</p>}
          </div>
        )}
      </form>

      <div role="status" className="space-y-2">
        {done && (
          <>
            <p className={verdict ? "text-sm font-medium text-success" : "text-sm font-medium text-destructive"}>
              {verdict ? "Right." : "Not quite."} It was <span lang={tag} dir="auto" className="text-lg">{written}</span>
              {!verdict && outcomes.at(-1)?.typed && <span className="block text-muted-foreground">You typed {outcomes.at(-1)?.typed}.</span>}
            </p>
            {count < ROUND ? (
              <Button type="button" autoFocus className="h-11 md:h-9" onClick={() => ask(count + 1)}>Next</Button>
            ) : (
              <div className="space-y-3 rounded-md border border-border p-3">
                <p className="text-sm font-medium">You got {right} of {ROUND} right.</p>
                {misses.length > 0 && (
                  <details className="rounded-md border border-border">
                    <summary className="min-h-11 cursor-pointer px-3 py-2.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring">
                      Review the {misses.length} you missed
                    </summary>
                    <ul className="space-y-2 px-3 pb-3">
                      {misses.map((miss, index) => (
                        <li key={index} className="flex items-center gap-2 text-sm">
                          <span className="min-w-0 flex-1">
                            <span lang={tag} dir="auto" className="font-medium">{miss.written}</span>
                            <span className="block text-muted-foreground">You typed {miss.typed || "nothing"}</span>
                          </span>
                          <Button type="button" variant="outline" className="h-11 shrink-0 gap-2 md:h-9" aria-label={`Hear ${miss.written}`}
                            onClick={() => void speak(id, miss.written, { serverVoice: false, lang: tag, rate: 0.8 })}>
                            <Volume2 className="size-4" aria-hidden /> Hear
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                <Button type="button" className="h-11 md:h-9" onClick={start}>Another round</Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
