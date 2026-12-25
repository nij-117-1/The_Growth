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
import { makeValue, spokenText, type Kind, type Value } from "../lib/values";
import { useVoice } from "./useVoice";

const ROUND = 5;
const HINTS: Record<Kind, string> = {
  number: "Type the number in digits, for example 42.",
  price: "Type the amount in digits, for example 350.",
  time: "Type the time, for example 15:30 or 3:30 pm.",
  date: "Choose the month and type the day.",
  phone: "Type all the digits you hear.",
};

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
  const [right, setRight] = useState(0);
  const [answer, setAnswer] = useState<Answer>(EMPTY_ANSWER);
  const [verdict, setVerdict] = useState<boolean | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  const play = (next: Value, rate = 0.9) => void speak(id, spokenText(next, tag), { serverVoice: false, lang: tag, rate });

  function ask(number: number) {
    const next = makeValue(kind, level, tag, new Date().getFullYear(), Math.random);
    setValue(next);
    setCount(number);
    setAnswer(EMPTY_ANSWER);
    setVerdict(null);
    play(next);
  }

  function start() {
    setRight(0);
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
    return (
      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          Five questions. For example, you hear a price in {language} and type 350. Read by your browser&apos;s voice; nothing is sent to an AI model.
        </p>
        <Button type="button" className="h-11 md:h-9" onClick={start}>Start listening</Button>
      </div>
    );
  }

  const written = spokenText(value, tag);
  const done = verdict !== null;

  function check(event: React.FormEvent) {
    event.preventDefault();
    if (!value || done || !isComplete(value, answer)) return;
    const ok = isRight(value, answer);
    setVerdict(ok);
    if (ok) setRight((n) => n + 1);
    else {
      const typed = kind === "date" ? [answer.year, answer.month, answer.day].filter(Boolean).join("-") : answer.text;
      void recordMistakeAction({ wrong: typed.slice(0, 500), right: written, note: `Heard in ${language} (${kind})`, activity: "numbers" }).catch(() => {});
    }
    if (count === ROUND) void recordPracticeAction({ activity: "numbers", topic: kind }).catch(() => {});
  }

  const set = (part: Partial<Answer>) => setAnswer((now) => ({ ...now, ...part }));
  const monthName = new Intl.DateTimeFormat(nativeTag, { month: "long", timeZone: "UTC" });

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">Question {count} of {ROUND}</p>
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
        {!done && <Button type="submit" className="h-11 md:h-9" disabled={!isComplete(value, answer)}>Check</Button>}
      </form>

      <div role="status" className="space-y-2">
        {done && (
          <>
            <p className={verdict ? "text-sm font-medium text-success" : "text-sm font-medium text-destructive"}>
              {verdict ? "Right." : "Not quite."} It was <span lang={tag} dir="auto" className="text-lg">{written}</span>
            </p>
            {count < ROUND ? (
              <Button type="button" autoFocus className="h-11 md:h-9" onClick={() => ask(count + 1)}>Next</Button>
            ) : (
              <div className="space-y-2">
                <p className="text-sm">{right} of {ROUND} right.</p>
                <Button type="button" className="h-11 md:h-9" onClick={start}>Another round</Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
