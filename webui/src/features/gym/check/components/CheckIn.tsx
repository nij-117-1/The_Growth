"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the page opens on your own baseline (latest scores with trend bars and a suggested repeat date) instead of a rules list; one primary "Start" action sits above the results; the rules are collapsed under "How the check-in works"; the first-run empty state shows an example that is labelled as made-up numbers; saving, saved and failed states give the next step. Check-in logic is unchanged.
/** The Brain check-in: intro, four parts in order, save, results. Stopping early saves nothing. */
import { Brain } from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, LoadingState } from "@/features/common/components/states";
import { PageHeader } from "@/features/common/components/page-header";
import { saveCheckAction } from "../actions";
import { type CheckResult, type Scores, suggestedNext } from "../lib/check";
import { SpanPart, WordsPart } from "./MemoryParts";
import { ReasoningPart } from "./ReasoningPart";
import { Results } from "./Results";
import { focusOnMount, formatDay, newSeed } from "./shared";
import { SpeedPart } from "./SpeedPart";

type Save = "saving" | "saved" | "failed" | "empty";

const NOTHING: Scores = { words: null, span: null, speed: null, reasoning: null };

const RULES = [
  "Four parts: word recall, digit span, matching speed and reasoning.",
  "Repeat about once a month, at a similar time of day, when rested.",
  "Use the same device, somewhere quiet, without notes or help.",
  "Each time the items are new and the difficulty is the same.",
  "Parts with timed display can be skipped. Stopping early saves nothing.",
  "Your scores are one baseline for you across all your skills. They are not split by skill, so you can compare them over time.",
];

export function CheckIn({ initial }: { initial: CheckResult[] }) {
  const [history, setHistory] = useState(initial);
  const [part, setPart] = useState<number | null>(null);
  const [scores, setScores] = useState(NOTHING);
  const [id, setId] = useState("");
  const [save, setSave] = useState<Save | null>(null);
  const [stopping, setStopping] = useState(false);
  const latest = history.at(-1);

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
      <PageHeader
        icon={Brain}
        title="Brain check-in"
        description="About 5 minutes. Your own baseline, to compare before and after."
      />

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
          {save === "saving" && <LoadingState label="Saving your check-in…" />}
          {save === "saved" && (
            <div ref={focusOnMount} tabIndex={-1} role="status" className="space-y-1 rounded-xl border border-primary/40 bg-primary/5 p-4 outline-none">
              <p className="font-semibold">Check-in saved. Your results are below.</p>
              {latest && <p className="text-sm text-muted-foreground">Suggested next check-in: from {formatDay(suggestedNext(latest.at))}. You do not need to do it sooner.</p>}
            </div>
          )}
          {save === "empty" && <p role="status" className="rounded-xl border bg-card p-4 text-sm">All parts were skipped, so nothing was saved.</p>}
          {save === "failed" && (
            <ErrorState
              message="Your check-in could not be saved. Your scores are kept on this page."
              onRetry={() => void persist(id, scores)}
              retryLabel="Try saving again"
            />
          )}

          {save !== "saving" && save !== "failed" && latest && (
            <section aria-label="Start" className="space-y-3 rounded-xl border bg-card p-4">
              <Button className="h-11 w-full sm:w-auto" onClick={start}>
                Start a new check-in
              </Button>
              <p className="text-sm text-muted-foreground">
                About 5 minutes. Last check-in {formatDay(latest.at)}. Suggested next from {formatDay(suggestedNext(latest.at))}.
              </p>
            </section>
          )}

          {save !== "saving" && save !== "failed" && !latest && (
            <EmptyState
              icon={Brain}
              title="No baseline yet"
              action={
                <Button className="h-11 w-full sm:w-auto" onClick={start}>
                  Start your first check-in
                </Button>
              }
            >
              <p>Your scores are compared only with your own earlier check-ins, so the first one is your starting point.</p>
              <dl className="mt-3 grid gap-2 text-left sm:grid-cols-2" aria-label="Example results, made-up numbers">
                {[
                  ["Word recall", "7 of 12"],
                  ["Digit span", "6 digits"],
                  ["Matching speed", "42 correct, 88% accuracy"],
                  ["Reasoning", "4 of 6"],
                ].map(([title, value]) => (
                  <div key={title} className="rounded-lg border bg-background p-2">
                    <dt className="text-xs text-muted-foreground">{title}</dt>
                    <dd className="font-semibold text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2 text-xs">Example with made-up numbers, not your data. It is not IQ, and not a medical or diagnostic test.</p>
            </EmptyState>
          )}

          {save !== "saving" && save !== "failed" && <Results history={history} onCleared={() => (setHistory([]), setSave(null))} />}

          {save !== "saving" && (
            <details className="rounded-xl border bg-card p-4">
              <summary className="flex min-h-11 cursor-pointer items-center rounded font-semibold focus-visible:ring-2 focus-visible:ring-ring">
                How the check-in works
              </summary>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {RULES.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}
