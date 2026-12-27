"use client";
/** The Brain check-in: intro, four parts in order, save, results. Stopping early saves nothing. */
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { saveCheckAction } from "../actions";
import type { CheckResult, Scores } from "../lib/check";
import { SpanPart, WordsPart } from "./MemoryParts";
import { ReasoningPart } from "./ReasoningPart";
import { Results } from "./Results";
import { focusOnMount, newSeed } from "./shared";
import { SpeedPart } from "./SpeedPart";

type Save = "saving" | "saved" | "failed" | "empty";

const NOTHING: Scores = { words: null, span: null, speed: null, reasoning: null };

export function CheckIn({ initial }: { initial: CheckResult[] }) {
  const [history, setHistory] = useState(initial);
  const [part, setPart] = useState<number | null>(null);
  const [scores, setScores] = useState(NOTHING);
  const [id, setId] = useState("");
  const [save, setSave] = useState<Save | null>(null);
  const [stopping, setStopping] = useState(false);

  const start = () => {
    setScores(NOTHING);
    setSave(null);
    setStopping(false);
    setId(`${newSeed().toString(36)}-${newSeed().toString(36)}-${newSeed().toString(36)}`);
    setPart(0);
  };

  const persist = useCallback(async (runId: string, result: Scores) => {
    setSave("saving");
    const response = await saveCheckAction({ id: runId, ...result }).catch(() => ({ ok: false }) as const);
    if (response.ok) setHistory(response.history);
    setSave(response.ok ? "saved" : "failed");
  }, []);

  const next = useCallback(
    (update: Partial<Scores>) => {
      const result = { ...scores, ...update };
      setScores(result);
      setStopping(false);
      if (part !== null && part < 3) return setPart(part + 1);
      setPart(null);
      if (Object.values(result).every((value) => value === null)) return setSave("empty");
      void persist(id, result);
    },
    [scores, part, id, persist],
  );
  // Stable while a part runs, so its timers are not restarted by a re-render.
  const speedDone = useCallback((speed: Scores["speed"]) => next({ speed }), [next]);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Brain check-in</h1>
        <p className="text-sm text-muted-foreground">About 5 minutes. Your own baseline, to compare before and after.</p>
      </header>

      {part !== null ? (
        <>
          <section className="rounded-xl border bg-card p-4" aria-label={`Part ${part + 1} of 4`}>
            {part === 0 && <WordsPart onDone={(words) => next({ words })} />}
            {part === 1 && <SpanPart onDone={(span) => next({ span })} />}
            {part === 2 && <SpeedPart onDone={speedDone} />}
            {part === 3 && <ReasoningPart onDone={(reasoning) => next({ reasoning })} />}
          </section>
          <Button variant="ghost" className="h-11" onClick={() => (stopping ? setPart(null) : setStopping(true))} onBlur={() => setStopping(false)}>
            {stopping ? "Tap again to stop. Nothing is saved." : "Stop check-in"}
          </Button>
        </>
      ) : (
        <>
          {save === "saving" && <p role="status">Saving your check-in…</p>}
          {save === "saved" && (
            <p ref={focusOnMount} tabIndex={-1} role="status" className="font-semibold outline-none">
              Check-in saved. Your results are below.
            </p>
          )}
          {save === "empty" && <p role="status">All parts were skipped, so nothing was saved.</p>}
          {save === "failed" && (
            <div role="alert" className="space-y-2 text-destructive">
              <p>Your check-in could not be saved. Your scores are kept on this page.</p>
              <Button variant="outline" className="h-11" onClick={() => void persist(id, scores)}>
                Try saving again
              </Button>
            </div>
          )}
          {(save === null || save === "empty") && (
            <section className="space-y-3 rounded-xl border bg-card p-4">
              <ul className="list-disc space-y-1 pl-5 text-sm">
                <li>Four parts: word recall, digit span, matching speed and reasoning.</li>
                <li>Repeat about once a month, at a similar time of day, when rested.</li>
                <li>Use the same device, somewhere quiet, without notes or help.</li>
                <li>Each time the items are new and the difficulty is the same.</li>
                <li>Parts with timed display can be skipped. Stopping early saves nothing.</li>
                <li>Your scores are one baseline for you across all your skills. They are not split by skill, so you can compare them over time.</li>
              </ul>
              <Button className="h-11 w-full sm:w-auto" onClick={start}>
                {history.length ? "Start a new check-in" : "Start your first check-in"}
              </Button>
              {!history.length && (
                <p className="text-sm text-muted-foreground">
                  After your first check-in you will see scores such as &quot;Word recall: 7 of 12&quot;. It is not IQ, and not a
                  medical or diagnostic test.
                </p>
              )}
            </section>
          )}
          {save !== "saving" && save !== "failed" && <Results history={history} onCleared={() => (setHistory([]), setSave(null))} />}
        </>
      )}
    </div>
  );
}
