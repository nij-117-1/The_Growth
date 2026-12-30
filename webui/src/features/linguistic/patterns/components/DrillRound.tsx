/** Substitution drill, one cue at a time. Code checks first; the model only on request. */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { recordMistakeAction, recordPracticeAction } from "../../memory/actions";
import { checkDrillAction } from "../actions/pattern";
import { matchesAnswer } from "../lib/answer";
import type { CheckVerdict, PatternResult } from "../lib/schema";

type State = "typing" | "correct" | "nomatch" | "shown" | "checked";

async function save(task: Promise<{ ok: boolean }>) {
  try {
    if ((await task).ok) return;
  } catch {}
  toast.error("Your progress could not be saved.");
}

export function DrillRound({
  result,
  onNewPattern,
  newPatternBusy = false,
  newPatternDisabled = false,
}: {
  result: PatternResult;
  /** Asks the model for the next pattern (shown when the drill is finished). */
  onNewPattern?: () => void;
  newPatternBusy?: boolean;
  newPatternDisabled?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [state, setState] = useState<State>("typing");
  const [verdict, setVerdict] = useState<CheckVerdict | null>(null);
  const [right, setRight] = useState(0);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isChecking, startTransition] = useTransition();

  const drill = result.drills[index];
  const language = result.target_language;
  const lang = speechLang(language);
  const answered = state === "correct" || state === "shown" || state === "checked";

  function miss(wrong: string) {
    void save(
      recordMistakeAction({
        wrong: wrong.slice(0, 500),
        right: drill.answers[0].slice(0, 500),
        note: drill.cue.slice(0, 500),
        activity: "patterns",
      }),
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (answered || isChecking || !typed.trim()) return;
    setError(null);
    if (matchesAnswer(typed, drill.answers, drill.reading)) {
      setState("correct");
      setRight((count) => count + 1);
    } else setState("nomatch");
  }

  function askModel() {
    setError(null);
    startTransition(async () => {
      try {
        const response = await checkDrillAction({ pattern: result.pattern, cue: drill.cue, expected: drill.answers[0], typed });
        if (!response.ok) return setError(response.error);
        setVerdict(response.data);
        setState("checked");
        if (response.data.correct) setRight((count) => count + 1);
        else miss(typed);
      } catch {
        setError("Could not reach the server. Try again.");
      }
    });
  }

  function reveal() {
    setState("shown");
    miss(typed);
  }

  function next() {
    setTyped("");
    setState("typing");
    setVerdict(null);
    setError(null);
    if (index + 1 < result.drills.length) return setIndex(index + 1);
    setDone(true);
    void save(recordPracticeAction({ activity: "patterns", topic: result.pattern.slice(0, 200) }));
  }

  function restart() {
    setIndex(0);
    setRight(0);
    setDone(false);
  }

  if (done) {
    const total = result.drills.length;
    return (
      <Card>
        <CardContent className="space-y-3 pt-0">
          <p role="status" className="text-base font-medium">
            Drill finished: {right} of {total} right.
          </p>
          {right < total && <p className="text-sm text-muted-foreground">The sentences you missed go to your review.</p>}
          <div className="flex flex-wrap gap-2">
            {onNewPattern && (
              <Button type="button" className="h-11 md:h-9" disabled={newPatternBusy || newPatternDisabled} onClick={onNewPattern}>
                {newPatternBusy ? "Preparing…" : "Next pattern"}
              </Button>
            )}
            <Button type="button" variant="outline" className="h-11 md:h-9" onClick={restart}>Drill again</Button>
          </div>
          {onNewPattern && <p className="text-xs text-muted-foreground">A new pattern is made by an AI model, like the first one.</p>}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="space-y-3 pt-0">
        <h2 className="text-sm font-semibold">Your turn: {index + 1} of {result.drills.length}</h2>
        <p className="text-lg" dir="auto">{drill.cue}</p>
        <p className="text-sm text-muted-foreground">
          Word to use: <span dir="auto" lang={lang} className="text-foreground">{drill.word}</span>
          {drill.word_reading && ` (${drill.word_reading})`} = {drill.word_meaning}
        </p>
        <form onSubmit={submit} className="space-y-2">
          <Input
            key={index}
            aria-label={`Type the sentence in ${language}`}
            placeholder={drill.reading ? `In ${language}, or romanized` : `In ${language}`}
            dir="auto"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={500}
            className="h-11 text-base"
            value={typed}
            readOnly={answered || isChecking}
            onChange={(event) => {
              setTyped(event.target.value);
              if (state === "nomatch") setState("typing");
            }}
          />
          {!answered && (
            <div className="flex flex-wrap gap-2">
              {state === "nomatch" ? (
                <Button type="button" className="h-11 md:h-9" disabled={isChecking} onClick={askModel}>
                  {isChecking ? "Checking…" : "Check my version"}
                </Button>
              ) : (
                <Button type="submit" className="h-11 md:h-9" disabled={!typed.trim()}>Check</Button>
              )}
              <Button type="button" variant="ghost" className="h-11 md:h-9" disabled={isChecking} onClick={reveal}>Show answer</Button>
            </div>
          )}
        </form>
        {state === "nomatch" && (
          <p role="status" className="text-sm">
            That is not one of the listed answers. Edit it, or check your version (the sentence is sent to an AI model).
          </p>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {answered && (
          <div className="space-y-2 rounded-lg border border-border bg-muted/50 p-3">
            <p role="status" className="text-sm font-medium">
              {state === "correct" && "Correct."}
              {state === "shown" && "Here is the answer. It will come back in your review."}
              {verdict && (verdict.correct ? "AI check: your version works." : "AI check: not quite.")}
            </p>
            {verdict && (
              <>
                <p className="text-sm" dir="auto">{verdict.feedback}</p>
                {!verdict.correct && (
                  <p className="text-sm">
                    Corrected: <span dir="auto" lang={lang}>{verdict.corrected}</span>
                    {verdict.corrected_reading && <span className="block text-muted-foreground">{verdict.corrected_reading}</span>}
                  </p>
                )}
              </>
            )}
            <p className="text-lg" dir="auto" lang={lang}>{drill.answers[0]}</p>
            {drill.reading && <p className="text-sm text-muted-foreground">{drill.reading}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <ListenButton text={drill.answers[0]} language={language} label="the answer" />
              <Button type="button" className="h-11 md:h-9" autoFocus onClick={next}>
                {index + 1 < result.drills.length ? "Next" : "Finish"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
