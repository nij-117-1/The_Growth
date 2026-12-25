"use client";
/** Part 1 (word recall) and part 2 (digit span forward). */
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  digitRun, scoreRecall, spanStart, spanStep, wordList,
  DIGIT_MS, SPAN_MISSES, SPAN_START, WORD_COUNT, WORD_MS, type Tally,
} from "../lib/check";
import { Flash, focusOnMount, newSeed, PartHeading } from "./shared";

const SKIP_NOTE = "If timed display does not work for you, skip this part. A skipped part is not compared.";

export function WordsPart({ onDone }: { onDone: (score: Tally | null) => void }) {
  const [list, setList] = useState<string[] | null>(null);
  const [recalling, setRecalling] = useState(false);
  const [typed, setTyped] = useState("");
  const shown = useCallback(() => setRecalling(true), []);

  if (!list) {
    return (
      <div className="space-y-4">
        <PartHeading>Part 1 of 4: Word recall</PartHeading>
        <p>
          You will see {WORD_COUNT} words, one at a time, {WORD_MS / 1000} seconds each. Then type as many as you remember, in any
          order. Do not write them down.
        </p>
        <p className="text-sm text-muted-foreground">{SKIP_NOTE}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button className="h-11" onClick={() => setList(wordList(newSeed()))}>
            Show the words
          </Button>
          <Button variant="ghost" className="h-11" onClick={() => onDone(null)}>
            Skip this part
          </Button>
        </div>
      </div>
    );
  }
  if (!recalling) return <Flash items={list} ms={WORD_MS} onDone={shown} />;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onDone({ correct: scoreRecall(list, typed), total: list.length });
      }}
    >
      <label htmlFor="recall" className="block font-medium">
        Type every word you remember, separated by spaces or new lines. Take your time.
      </label>
      <Textarea id="recall" ref={focusOnMount} rows={6} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} className="text-base" />
      <Button type="submit" className="h-11 w-full sm:w-auto">
        I am done
      </Button>
    </form>
  );
}

type Stage = "intro" | "show" | "type";

export function SpanPart({ onDone }: { onDone: (score: number | null) => void }) {
  const [stage, setStage] = useState<Stage>("intro");
  const [span, setSpan] = useState(spanStart);
  const [digits, setDigits] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const shown = useCallback(() => setStage("type"), []);

  const show = (length: number) => {
    setDigits(digitRun(newSeed(), length).split(""));
    setTyped("");
    setStage("show");
  };

  if (stage === "intro") {
    return (
      <div className="space-y-4">
        <PartHeading>Part 2 of 4: Digit span</PartHeading>
        <p>
          Digits appear one at a time. Type them back in the same order. It starts with {SPAN_START} digits and gets longer. It ends
          after {SPAN_MISSES} misses.
        </p>
        <p className="text-sm text-muted-foreground">{SKIP_NOTE}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button className="h-11" onClick={() => show(span.length)}>
            Start
          </Button>
          <Button variant="ghost" className="h-11" onClick={() => onDone(null)}>
            Skip this part
          </Button>
        </div>
      </div>
    );
  }
  if (stage === "show") return <Flash items={digits} ms={DIGIT_MS} onDone={shown} />;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!typed) return;
        const next = spanStep(span, typed === digits.join(""));
        if (next.done) return onDone(next.best);
        setSpan(next);
        show(next.length);
      }}
    >
      <label htmlFor="span" className="block font-medium">
        Type the {digits.length} digits in order, then press Enter.
      </label>
      <Input id="span" ref={focusOnMount} inputMode="numeric" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))} className="h-12 max-w-xs font-mono text-xl tracking-widest" />
      <Button type="submit" className="h-11 w-full sm:w-auto" disabled={!typed}>
        Next
      </Button>
    </form>
  );
}
