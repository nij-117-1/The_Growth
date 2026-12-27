"use client";

/** A monthly self-rating, a weekly noticing question, and counted patterns. Nothing here uses AI. */
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { deleteInnerAction, saveNoteAction, saveRatingAction } from "../actions/inner";
import { ACTIONS, PATTERN_MINIMUM, RATING_ITEMS, RATING_LABELS, whatHelps, type Inner, type InnerKind, type patterns } from "../lib/calm";
import { suggestsDanger } from "../lib/safety";
import { BackToFeel } from "./BackToFeel";
import { Chip } from "./Chip";
import { Remove } from "./Remove";
import { PracticeLine, SafetyNote } from "./SafetyNote";

const CARD = "space-y-3 rounded-xl border bg-card p-4";
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const counted = (items: { name: string; times: number }[]) => items.map((item) => `${item.name} (${item.times})`).join(", ");

export function Patterns({ inner, found, checkIns }: { inner: Inner; found: ReturnType<typeof patterns>; checkIns: number }) {
  const [data, setData] = useState(inner);
  const [scores, setScores] = useState<number[]>(RATING_ITEMS.map(() => 0));
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const helps = whatHelps(data.moments);
  const latest = data.ratings[0];
  const first = data.ratings.at(-1);

  const run = (work: () => Promise<void>) => {
    setError("");
    setStatus("");
    startTransition(async () => {
      try {
        await work();
      } catch {
        setError("Something went wrong. Try again.");
      }
    });
  };
  const remove = (kind: InnerKind, id: string | null) =>
    run(async () => {
      const result = await deleteInnerAction(kind, id);
      if (!result.ok) return setError(result.error);
      setData((all) => ({ ...all, [kind]: id === null ? [] : all[kind].filter((item) => item.id !== id) }));
      setStatus("Deleted.");
    });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <BackToFeel />
      <header>
        <h1 className="text-2xl font-bold tracking-tight">What helps me</h1>
        <p className="text-sm text-muted-foreground">Your patterns, counted from what you saved. Slow skills have flat weeks, and that is normal.</p>
      </header>
      <p role="status" className="text-sm">{status}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <section className={CARD}>
            <h2 className="font-semibold">What usually helps you</h2>
            {helps.length === 0 && <p className="text-sm text-muted-foreground">Nothing yet. Try “How are you right now?” on Today. For example: “Slow breathing: better 4 of 5 times”.</p>}
            <ul className="space-y-1 text-sm">
              {helps.map((item) => (
                <li key={item.action}>
                  <span className="font-medium">{ACTIONS[item.action].title}:</span> better {item.better} of {item.tried}
                  {item.before !== null && `; strength usually goes from ${item.before} to ${item.after}`}
                </li>
              ))}
            </ul>
            {data.moments.length > 0 && <Remove what={`all ${data.moments.length} calm moments`} disabled={pending} onConfirm={() => remove("moments", null)} />}
          </section>
          <section className={CARD}>
            <h2 className="font-semibold">Check-in patterns</h2>
            {found ? (
              <ul className="space-y-1 text-sm">
                <li>Most common feelings: {counted(found.feelings)}</li>
                {found.needs.length > 0 && <li>Most common needs: {counted(found.needs)}</li>}
                {found.day && <li>“{found.family}” check-ins come most often on {found.day}.</li>}
                {found.recent !== null && <li>Average strength, last 4 weeks: {found.recent} of 5{found.earlier !== null && ` (the 4 weeks before: ${found.earlier})`}</li>}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Patterns appear after {PATTERN_MINIMUM} check-ins. You have {checkIns}. <Link href="/wellbeing/feel/check-in" className="underline">Check in</Link></p>
            )}
          </section>
          <section className={CARD}>
            <h2 className="font-semibold">This week: what did you notice about yourself?</h2>
            <form className="space-y-2" onSubmit={(event) => {
              event.preventDefault();
              run(async () => {
                const result = await saveNoteAction({ text: note });
                if (!result.ok) return setError(result.error);
                setData((all) => ({ ...all, notes: [result.data, ...all.notes] }));
                setNote("");
                setStatus("Saved.");
              });
            }}>
              <Textarea aria-label="What did you notice about yourself?" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} placeholder="e.g. I go quiet when I am worried." className="text-base" />
              {suggestsDanger(note) && <SafetyNote />}
              <Button type="submit" variant="outline" className="h-11" disabled={!note.trim() || pending}>Save</Button>
            </form>
            <ul className="space-y-2 text-sm">
              {data.notes.slice(0, 10).map((item) => (
                <li key={item.id} className="break-words">
                  <span className="text-muted-foreground">{day.format(new Date(item.createdAt))}:</span> {item.text}{" "}
                  <Remove what="this note" disabled={pending} onConfirm={() => remove("notes", item.id)} />
                </li>
              ))}
            </ul>
          </section>
        </div>
        <section className={CARD}>
          <h2 className="font-semibold">Monthly self-rating</h2>
          <p className="text-sm text-muted-foreground">Optional. How you see yourself this month, not a score of you. Saving again this month replaces it.</p>
          {latest && first && (
            <ul className="space-y-1 text-sm">
              {RATING_ITEMS.map((item, index) => (
                <li key={item}>
                  {item}: <span className="font-medium">{RATING_LABELS[latest.scores[index] - 1]}</span>
                  {first !== latest && ` (first time: ${RATING_LABELS[first.scores[index] - 1]})`}
                </li>
              ))}
            </ul>
          )}
          <details open={!latest}>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Rate this month</summary>
            <form className="space-y-3" onSubmit={(event) => {
              event.preventDefault();
              run(async () => {
                const result = await saveRatingAction({ scores });
                if (!result.ok) return setError(result.error);
                setData((all) => ({ ...all, ratings: [result.data, ...all.ratings.filter((r) => r.createdAt.slice(0, 7) !== result.data.createdAt.slice(0, 7))] }));
                setStatus("Saved.");
              });
            }}>
              {RATING_ITEMS.map((item, index) => (
                <fieldset key={item}>
                  <legend className="mb-1 text-sm font-medium">{item}</legend>
                  <div className="flex flex-wrap gap-2">
                    {RATING_LABELS.map((label, value) => (
                      <Chip key={label} name={`rating-${index}`} label={label} checked={scores[index] === value + 1}
                        onChange={() => setScores((all) => all.map((s, i) => (i === index ? value + 1 : s)))} />
                    ))}
                  </div>
                </fieldset>
              ))}
              <Button type="submit" className="h-11" disabled={scores.includes(0) || pending}>Save rating</Button>
            </form>
          </details>
          {data.ratings.length > 0 && <Remove what="all ratings" disabled={pending} onConfirm={() => remove("ratings", null)} />}
        </section>
      </div>
      <PracticeLine>
        Saved to your account and not sent to any AI. All your days of showing up are in the <Link href="/organise/log" className="underline">activity log</Link>.
      </PracticeLine>
    </div>
  );
}
