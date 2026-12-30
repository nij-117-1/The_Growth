"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: a "same as last time" shortcut and an example that fills the form in one tap, so a repeat check-in is two taps; the save line names what will be saved; a saved check-in leads to the next step (what helps, back to Feel) instead of ending; the history opens with a short summary (this week, most often).
/** Name a feeling, how strong, what set it off and what you need. History beside it. */
import { useState, useTransition } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { deleteCheckInAction, saveCheckInAction } from "../actions/checkin";
import { repeatCheckIn, summariseCheckIns, type CheckInPrefill } from "../lib/checkin-summary";
import { suggestsDanger } from "../lib/safety";
import { FAMILIES, INTENSITY, NEEDS, type CheckIn as Entry } from "../types";
import { BackToFeel } from "./BackToFeel";
import { Chip } from "./Chip";
import { MatchedAction } from "./MatchedAction";
import { PracticeLine, SafetyNote } from "./SafetyNote";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** The example from the empty history. Filling it in is one tap; the person still chooses to save. */
const EXAMPLE: CheckInPrefill = { family: "afraid", feeling: "Nervous", intensity: 3, trigger: "Before a meeting", need: "Clarity" };

export function CheckIn({ initial, asOf }: { initial: Entry[]; asOf: string }) {
  const [history, setHistory] = useState(initial);
  const summary = summariseCheckIns(history, asOf);
  const [family, setFamily] = useState<(typeof FAMILIES)[number] | null>(null);
  const [feeling, setFeeling] = useState("");
  const [intensity, setIntensity] = useState(3);
  const [trigger, setTrigger] = useState("");
  const [need, setNeed] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [danger, setDanger] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [last, setLast] = useState<Entry | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (work: () => Promise<void>) => {
    setError("");
    setStatus("");
    startTransition(async () => {
      try {
        await work();
      } catch {
        setError("Something went wrong. Your answers are kept. Try again.");
      }
    });
  };

  /** Fills the form from saved values. Nothing is saved until the person presses Save. */
  const prefill = (values: CheckInPrefill) => {
    const group = FAMILIES.find((item) => item.id === values.family);
    if (!group) return;
    setError("");
    setStatus("");
    setLast(null);
    setFamily(group);
    setFeeling(values.feeling);
    setIntensity(values.intensity);
    setTrigger(values.trigger);
    setNeed(values.need);
  };

  const save = () =>
    run(async () => {
      if (!family) return;
      const result = await saveCheckInAction({ family: family.id, feeling, intensity, trigger, need });
      if (!result.ok) return setError(result.error);
      setHistory((list) => [result.data, ...list]);
      setLast(result.data);
      setDanger(suggestsDanger(`${trigger} ${need}`));
      setFamily(null);
      setFeeling("");
      setIntensity(3);
      setTrigger("");
      setNeed("");
      setStatus("Saved. Well done for noticing.");
    });

  const remove = (id: string | null) =>
    run(async () => {
      const result = await deleteCheckInAction(id);
      if (!result.ok) return setError(result.error);
      setHistory((list) => (id === null ? [] : list.filter((item) => item.id !== id)));
      setConfirm("");
      setStatus("Deleted.");
    });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <BackToFeel />
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Emotion Check-in</h1>
        <p className="text-sm text-muted-foreground">Name what you feel. About 1 minute.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <form
          className="min-w-0 space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          {history.length > 0 && family === null && (
            <Button type="button" variant="outline" className="h-11 w-full justify-start sm:w-auto"
              onClick={() => prefill(repeatCheckIn(history[0]))}>
              Same as last time: {history[0].feeling}, {INTENSITY[history[0].intensity - 1].toLowerCase()}
            </Button>
          )}
          <fieldset className="space-y-2">
            <legend className="mb-2 font-medium">Roughly, how do you feel?</legend>
            <div className="flex flex-wrap gap-2">
              {FAMILIES.map((item) => (
                <Chip key={item.id} name="family" label={item.label} checked={family?.id === item.id}
                  onChange={() => { setFamily(item); setFeeling(""); setStatus(""); setLast(null); }} />
              ))}
            </div>
          </fieldset>

          {family && (
            <>
              <fieldset>
                <legend className="mb-2 font-medium">Which word fits best?</legend>
                <div className="flex flex-wrap gap-2">
                  {family.words.map((word) => (
                    <Chip key={word} name="feeling" label={word} checked={feeling === word} onChange={() => setFeeling(word)} />
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 font-medium">How strong is it?</legend>
                <div className="flex flex-wrap gap-2">
                  {INTENSITY.map((label, index) => (
                    <Chip key={label} name="intensity" label={label} checked={intensity === index + 1} onChange={() => setIntensity(index + 1)} />
                  ))}
                </div>
              </fieldset>
              <label className="block space-y-1 font-medium">
                What set it off? <span className="text-sm font-normal text-muted-foreground">(optional)</span>
                <Textarea value={trigger} maxLength={1000} onChange={(e) => setTrigger(e.target.value)} className="text-base" />
              </label>
              <div className="space-y-2">
                <label className="block space-y-1 font-medium">
                  What do you need? <span className="text-sm font-normal text-muted-foreground">(optional)</span>
                  <Input value={need} maxLength={200} onChange={(e) => setNeed(e.target.value)} className="h-11 text-base" />
                </label>
                <div role="group" aria-label="Common needs" className="flex flex-wrap gap-2">
                  {NEEDS.map((item) => (
                    <Button key={item} type="button" variant={need === item ? "default" : "outline"} aria-pressed={need === item}
                      className="h-11 sm:h-9" onClick={() => setNeed(need === item ? "" : item)}>
                      {item}
                    </Button>
                  ))}
                </div>
              </div>
            </>
          )}

          {last && (
            <section aria-label="Something to try now" className="rounded-xl border bg-card p-4">
              <MatchedAction key={last.id} family={last.family} intensity={last.intensity} />
            </section>
          )}
          {(danger || suggestsDanger(`${trigger} ${need}`)) && <SafetyNote />}
          <div className="space-y-2">
            <Button type="submit" className="h-11 w-full sm:w-auto" disabled={!feeling || pending} aria-describedby="save-hint">
              {pending ? "Please wait…" : "Save check-in"}
            </Button>
            <p id="save-hint" className="text-sm text-muted-foreground">
              {family && feeling
                ? `Saving: ${family.label}, ${feeling}, ${INTENSITY[intensity - 1].toLowerCase()}.`
                : family
                  ? "Choose the word that fits best to save."
                  : "Choose a feeling above to start."}
            </p>
          </div>
          <p role="status" className="text-sm">{status}</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {last && (
            <nav aria-label="Next steps" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              <Link href="/personal/feel/patterns" className="inline-flex min-h-11 items-center rounded font-medium text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">
                See what helps me
              </Link>
              <Link href="/personal/feel" className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                Back to Feel
              </Link>
            </nav>
          )}
          <PracticeLine>Check-ins are saved to your account and are not sent to any AI.</PracticeLine>
        </form>

        <aside aria-label="Past check-ins" className="min-w-0 space-y-2">
          <h2 className="font-semibold">Past check-ins</h2>
          {history.length === 0 ? (
            <div className="space-y-2 text-sm">
              <p className="text-muted-foreground">Nothing yet. For example: “Nervous, medium, before a meeting. I need clarity.”</p>
              <Button type="button" variant="outline" className="h-11 w-full sm:h-9 sm:w-auto" onClick={() => prefill(EXAMPLE)}>
                Use this example
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {summary.total} saved · {summary.thisWeek} in the last 7 days
              {summary.mostOften && <> · most often {summary.mostOften.toLowerCase()}</>}
            </p>
          )}
          {history.slice(0, 30).map((item) => (
            <details key={item.id} className="rounded-lg border bg-card p-3">
              <summary className="min-h-6 cursor-pointer text-sm font-medium">
                {day.format(new Date(item.createdAt))} · {item.feeling}
              </summary>
              <div className="mt-2 space-y-1 text-sm break-words">
                <p>{INTENSITY[item.intensity - 1]}</p>
                {item.trigger && <p className="whitespace-pre-wrap text-muted-foreground">{item.trigger}</p>}
                {item.need && <p className="text-muted-foreground">Needed: {item.need}</p>}
                <Button variant={confirm === item.id ? "destructive" : "ghost"} className="h-11 sm:h-9" disabled={pending}
                  onClick={() => (confirm === item.id ? remove(item.id) : setConfirm(item.id))}>
                  <Trash2 aria-hidden="true" />
                  {confirm === item.id ? `Tap again to delete “${item.feeling}”` : "Delete"}
                </Button>
              </div>
            </details>
          ))}
          {history.length > 1 && (
            <Button variant={confirm === "all" ? "destructive" : "ghost"} className="h-11 sm:h-9" disabled={pending}
              onClick={() => (confirm === "all" ? remove(null) : setConfirm("all"))}>
              <Trash2 aria-hidden="true" />
              {confirm === "all" ? `Tap again to delete all ${history.length}` : "Delete all"}
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
