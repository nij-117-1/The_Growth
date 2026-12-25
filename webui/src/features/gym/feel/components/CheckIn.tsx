"use client";

/** Name a feeling, how strong, what set it off and what you need. History beside it. */
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { deleteCheckInAction, saveCheckInAction } from "../actions/checkin";
import { suggestsDanger } from "../lib/safety";
import { FAMILIES, INTENSITY, NEEDS, type CheckIn as Entry } from "../types";
import { BackToFeel } from "./BackToFeel";
import { Chip } from "./Chip";
import { MatchedAction } from "./MatchedAction";
import { PracticeLine, SafetyNote } from "./SafetyNote";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function CheckIn({ initial }: { initial: Entry[] }) {
  const [history, setHistory] = useState(initial);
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
                    <Button key={item} type="button" variant={need === item ? "secondary" : "outline"} aria-pressed={need === item}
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
          <Button type="submit" className="h-11 w-full sm:w-auto" disabled={!feeling || pending}>
            {pending ? "Please wait…" : "Save check-in"}
          </Button>
          <p role="status" className="text-sm">{status}</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <PracticeLine>Check-ins are saved to your account and are not sent to any AI.</PracticeLine>
        </form>

        <aside aria-label="Past check-ins" className="min-w-0 space-y-2">
          <h2 className="font-semibold">Past check-ins</h2>
          {history.length === 0 && (
            <p className="text-sm text-muted-foreground">Nothing yet. For example: “Nervous, medium, before a meeting. I need clarity.”</p>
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
