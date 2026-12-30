"use client";
/** The Find bench: inspect a message through the lenses, call it, and see the answer at once. */
import { useEffect, useRef, useState } from "react";
import { Check, ScanSearch, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { saveStegoSetAction } from "../actions/record";
import { buildFindDrill, DRILL_KINDS, explainClean, kindOf, type DrillAnswer, type DrillKind } from "../lib/drill";
import { scoreSet, setTotals, tallySets, type StegoSet } from "../lib/record";
import { METHOD_NAMES, revealAnyText } from "../lib/stego";
import { field, panel, Specimen, type Lenses } from "./shared";

const KIND_NAMES: Record<DrillKind, string> = {
  "zero-width": "Invisible characters",
  whitespace: "Trailing spaces",
  clean: "Clean messages",
};
const TIPS: Record<DrillKind, string> = {
  "zero-width": "Turn on the invisible-character lens. A long run of 0 and 1 marks carries data.",
  whitespace: "Turn on the line-ending lens. Spaces and tabs on line after line are a pattern.",
  clean: "One odd character is not a message. Ask whether it has an ordinary job.",
};

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function FindDrill({
  initialDrill,
  initialSets,
  onHide,
}: {
  initialDrill: DrillAnswer[];
  initialSets: StegoSet[];
  onHide: () => void;
}) {
  const [drill, setDrill] = useState(initialDrill);
  const [calls, setCalls] = useState<(boolean | null)[]>(() => initialDrill.map(() => null));
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const [lenses, setLenses] = useState<Lenses>({ invisible: false, endings: false });
  const [sets, setSets] = useState(initialSets);
  const [save, setSave] = useState<{ state: "idle" | "saving" | "saved" } | { state: "failed"; error: string }>({ state: "idle" });
  const [finished, setFinished] = useState<StegoSet | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const current = drill[index];
  const call = calls[index];
  const answered = call !== null;
  const judged = calls.filter((value) => value !== null).length;
  const isRight = (i: number) => calls[i] === drill[i].item.hidden;

  // The verdict buttons go away once used, so focus moves to the next step.
  useEffect(() => {
    if (answered && !done) nextRef.current?.focus({ preventScroll: true });
  }, [answered, index, done]);

  const store = async (set: StegoSet) => {
    setSave({ state: "saving" });
    const result = await saveStegoSetAction(set).catch(() => ({ ok: false as const, error: "Your score was not saved. Try again." }));
    if (result.ok) {
      setSets(result.data);
      setSave({ state: "saved" });
    } else setSave({ state: "failed", error: result.error });
  };

  const finish = () => {
    const results = drill.map((answer, i) => ({ kind: kindOf(answer), right: isRight(i) }));
    const set = { id: newId(), at: new Date().toISOString(), kinds: scoreSet(results) };
    setFinished(set);
    setDone(true);
    void store(set);
  };

  const next = () => {
    const open = calls.findIndex((value) => value === null);
    if (open < 0) finish();
    else {
      const after = calls.findIndex((value, i) => i > index && value === null);
      setIndex(after >= 0 ? after : open);
    }
  };

  const restart = () => {
    const fresh = buildFindDrill(8);
    setDrill(fresh);
    setCalls(fresh.map(() => null));
    setIndex(0);
    setDone(false);
    setFinished(null);
    setSave({ state: "idle" });
  };

  const found = current.item.hidden ? revealAnyText(current.item.text) : null;
  const tally = tallySets(sets);
  const lensButton = (key: keyof Lenses, label: string) => (
    <Button
      variant={lenses[key] ? "default" : "outline"}
      aria-pressed={lenses[key]}
      className="h-auto min-h-11 flex-1 basis-32 whitespace-normal sm:flex-none"
      onClick={() => setLenses({ ...lenses, [key]: !lenses[key] })}
    >
      <ScanSearch aria-hidden className="size-4" />
      {label}
    </Button>
  );

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 space-y-4">
        <section className={cn(panel, "space-y-4")} aria-label="Find hidden messages">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h2 className="font-semibold">Find the hidden messages</h2>
            <p className="text-sm text-muted-foreground">{judged} of {drill.length} judged</p>
          </div>

          <ol className="grid grid-cols-4 gap-1 sm:grid-cols-8" aria-label="Progress through this set">
            {drill.map((answer, i) => {
              const state = calls[i] === null ? "open" : isRight(i) ? "correct" : "missed";
              return (
                <li key={answer.item.id}>
                  <button
                    type="button"
                    aria-current={!done && i === index ? "step" : undefined}
                    aria-label={`Message ${i + 1}: ${state}`}
                    onClick={() => {
                      setIndex(i);
                      setDone(false);
                    }}
                    className={cn(
                      "flex h-11 w-full items-center justify-center rounded-md border text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      !done && i === index ? "border-primary ring-1 ring-primary" : "border-border",
                      state !== "open" && "bg-muted",
                    )}
                  >
                    {state === "open" ? i + 1 : state === "correct" ? <Check aria-hidden className="size-4" /> : <X aria-hidden className="size-4 text-destructive" />}
                  </button>
                </li>
              );
            })}
          </ol>

          {done && finished ? (
            <Results drill={drill} calls={calls} score={finished} />
          ) : (
            <>
              <p className="text-sm font-medium">Message {index + 1} of {drill.length}</p>
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lenses">
                <span aria-hidden className="w-full text-sm text-muted-foreground sm:w-auto">Lenses</span>
                {lensButton("invisible", "Invisible characters")}
                {lensButton("endings", "Line endings")}
              </div>
              <Specimen key={current.item.id} text={current.item.text} lenses={lenses} />

              {!answered ? (
                <fieldset>
                  <legend className="mb-2 text-sm text-muted-foreground">Is something hidden in it?</legend>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" className="h-12" onClick={() => setCalls(calls.map((v, i) => (i === index ? false : v)))}>Clean</Button>
                    <Button variant="outline" className="h-12" onClick={() => setCalls(calls.map((v, i) => (i === index ? true : v)))}>Hidden</Button>
                  </div>
                </fieldset>
              ) : (
                <div className="space-y-3 rounded-lg border border-border bg-muted p-3 text-sm">
                  <div role="status" className="space-y-1">
                    <p className="flex items-center gap-2 font-semibold">
                      {isRight(index) ? <Check aria-hidden className="size-4" /> : <X aria-hidden className="size-4 text-destructive" />}
                      {isRight(index) ? "Correct" : "Missed"}: this one is {current.item.hidden ? "hiding a message" : "clean"}.
                    </p>
                    {found ? (
                      <p className="break-words">
                        It says <strong className="font-mono">{found.secret}</strong>. Method: {METHOD_NAMES[found.method].toLowerCase()}.
                      </p>
                    ) : (
                      <p>{explainClean(current.item.text)}</p>
                    )}
                  </div>
                  <Button ref={nextRef} className="h-11 w-full sm:w-auto" onClick={next}>
                    {judged === drill.length ? "See results" : "Next message"}
                  </Button>
                </div>
              )}
            </>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <Button variant={done ? "default" : "outline"} className="h-11" onClick={restart}>New set</Button>
            {done && <Button variant="outline" className="h-11" onClick={onHide}>Hide one yourself</Button>}
            {done && save.state === "saving" && <p role="status" className="text-sm text-muted-foreground">Saving your score…</p>}
            {done && save.state === "saved" && <p role="status" className="text-sm text-muted-foreground">Score saved.</p>}
            {done && save.state === "failed" && finished && (
              <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
                {save.error}
                <Button variant="outline" className="h-11" onClick={() => void store(finished)}>Save again</Button>
              </div>
            )}
          </div>
        </section>

        <InspectOwn />
      </div>

      <aside className={cn(panel, "space-y-3 text-sm")} aria-label="Your record">
        <h2 className="font-semibold">Your record</h2>
        {sets.length === 0 ? (
          <p className="text-muted-foreground">
            No sets yet. Finish all 8 messages and your score shows here, split by the kind of hiding, so you can see what slips past you.
          </p>
        ) : (
          <>
            <ul className="space-y-2">
              {tally.rows.map((row) => (
                <li key={row.kind} className="space-y-1">
                  <div className="flex justify-between gap-2">
                    <span>{KIND_NAMES[row.kind]}</span>
                    <span className="tabular-nums">{row.right} of {row.total}</span>
                  </div>
                  <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full bg-primary" style={{ width: `${row.total ? (100 * row.right) / row.total : 0}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="rounded-lg bg-muted p-3">
              {tally.weakest ? <><strong>Look next for:</strong> {TIPS[tally.weakest]}</> : "Nothing has slipped past you yet."}
            </p>
            <p className="text-muted-foreground">
              Recent sets: {sets.slice(0, 5).map((set) => { const t = setTotals(set); return `${t.right}/${t.total}`; }).join(", ")} (newest first)
            </p>
          </>
        )}
        <p className="text-xs text-muted-foreground">Only your scores are saved, for the skill you have selected. Message text is not.</p>
      </aside>
    </div>
  );
}

function Results({ drill, calls, score }: { drill: DrillAnswer[]; calls: (boolean | null)[]; score: StegoSet }) {
  const { right, total } = setTotals(score);
  return (
    <div className="space-y-3">
      <p role="status" className="text-2xl font-bold tracking-tight">{right} of {total} correct</p>
      <p className="text-sm text-muted-foreground">
        {DRILL_KINDS.filter((kind) => score.kinds[kind].total > 0)
          .map((kind) => `${KIND_NAMES[kind]}: ${score.kinds[kind].right} of ${score.kinds[kind].total}`)
          .join(". ")}
        . Select a number above to look at a message again.
      </p>
      <ul className="grid gap-2 text-sm sm:grid-cols-2">
        {drill.map((answer, i) => {
          const found = answer.item.hidden ? revealAnyText(answer.item.text) : null;
          return (
            <li key={answer.item.id} className="rounded-lg border border-border p-3">
              <p className="font-medium">
                #{i + 1}: {calls[i] === answer.item.hidden ? "Correct" : "Missed"} ({answer.item.hidden ? "hidden" : "clean"})
              </p>
              <p className="break-words text-muted-foreground">
                {found ? <>Secret: <span className="font-mono text-foreground">{found.secret}</span></> : "No secret"}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Puts the person's own text under the same lenses. It never leaves the browser. */
function InspectOwn() {
  const [text, setText] = useState("");
  const found = text ? revealAnyText(text) : null;
  return (
    <details className={cn(panel, "py-1 sm:py-1")}>
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Inspect your own text
      </summary>
      <div className="space-y-3 pt-2 pb-3">
        <label className="grid gap-1 text-sm font-medium">
          Paste a message to check
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className={field} />
        </label>
        {text && (
          <>
            <p role="status" className="text-sm font-medium break-words">
              {found
                ? `Hidden message found: ${found.secret} (${METHOD_NAMES[found.method].toLowerCase()})`
                : "No message found by the two methods in this lab. Other methods could still be in use."}
            </p>
            <Specimen text={text} lenses={{ invisible: true, endings: true }} />
          </>
        )}
        <p className="text-xs text-muted-foreground">This check runs in your browser. The text is not sent or saved.</p>
      </div>
    </details>
  );
}
