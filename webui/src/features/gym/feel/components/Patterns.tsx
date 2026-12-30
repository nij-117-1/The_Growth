"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the page opens with one lead line (the skill that has worked, or progress to patterns) and a next action; each helpful skill shows a bar of how often it worked; the monthly rating is a compact 3-then-5 grid instead of wrapped chips and stays closed once rated.

/** A monthly self-rating, a weekly noticing question, and counted patterns. Nothing here uses AI. */
import Link from "next/link";
import { useState, useTransition } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/features/common/components/page-header";
import { EmptyState } from "@/features/common/components/states";
import { deleteInnerAction, saveNoteAction, saveRatingAction } from "../actions/inner";
import { ACTIONS, PATTERN_MINIMUM, RATING_ITEMS, RATING_LABELS, whatHelps, type Inner, type InnerKind, type patterns } from "../lib/calm";
import { leadFor, progressPercent, strengthChange, type Lead } from "../lib/patterns-view";
import { suggestsDanger } from "../lib/safety";
import { BackToFeel } from "./BackToFeel";
import { Remove } from "./Remove";
import { PracticeLine, SafetyNote } from "./SafetyNote";

const CARD = "space-y-3 rounded-xl border bg-card p-4";
const LINK_BUTTON = buttonVariants({ variant: "outline" }) + " h-11";
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const counted = (items: { name: string; times: number }[]) => items.map((item) => `${item.name} (${item.times})`).join(", ");
const times = (n: number) => (n === 1 ? "time" : "times");

/** A plain bar with its value in words for screen readers. */
function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} aria-valuetext={`${value} of ${max}`} className="h-2 overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-500" style={{ width: `${progressPercent(value, max)}%` }} />
    </div>
  );
}

function LeadLine({ lead, checkIns }: { lead: Lead; checkIns: number }) {
  if (lead.kind === "help") {
    return (
      <p className="text-base">
        Your strongest help so far: <span className="font-semibold">{ACTIONS[lead.action].title}</span>, better {lead.better} of {lead.tried} {times(lead.tried)}. Use it again the next time a feeling is strong.
      </p>
    );
  }
  if (lead.kind === "progress") {
    const left = lead.need - lead.have;
    return (
      <div className="space-y-2">
        <p className="text-base">
          Patterns start at {lead.need} check-ins. You have {checkIns}. {left} more to go.
        </p>
        <Meter value={lead.have} max={lead.need} label="Check-ins toward your patterns" />
      </div>
    );
  }
  return <p className="text-base">Your patterns are ready below. Keep checking in to see if they change.</p>;
}

export function Patterns({ inner, found, checkIns }: { inner: Inner; found: ReturnType<typeof patterns>; checkIns: number }) {
  const [data, setData] = useState(inner);
  const [scores, setScores] = useState<number[]>(RATING_ITEMS.map(() => 0));
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const helps = whatHelps(data.moments);
  const lead = leadFor(helps, checkIns);
  const latest = data.ratings[0];
  const first = data.ratings.at(-1);
  const change = found ? strengthChange(found.recent, found.earlier) : null;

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
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <BackToFeel />
      <PageHeader
        icon={Sparkles}
        title="What helps me"
        description="Your patterns, counted from what you saved. Slow skills have flat weeks, and that is normal."
      />
      <p role="status" className="text-sm">{status}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <section aria-label="Summary" className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0 flex-1 space-y-1">
          <LeadLine lead={lead} checkIns={checkIns} />
        </div>
        <Link href="/personal/feel/check-in" className={LINK_BUTTON + " w-full sm:w-auto"}>Check in now</Link>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <section className={CARD}>
            <h2 className="font-semibold">What usually helps you</h2>
            {helps.length === 0 && (
              <EmptyState icon={Sparkles} title="Nothing counted yet">
                Try a two-minute skill when a feeling is strong, then say if it helped. For example: “Slow breathing: better 4 of 5 times”.
                <span className="mt-2 block">
                  <Link href="/personal/feel" className="underline underline-offset-4">Start on Feel</Link>
                </span>
              </EmptyState>
            )}
            <ul className="space-y-3 text-sm">
              {helps.map((item) => (
                <li key={item.action} className="space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-medium">{ACTIONS[item.action].title}</span>
                    <span>better {item.better} of {item.tried} {times(item.tried)}</span>
                  </div>
                  <Meter value={item.better} max={item.tried} label={`${ACTIONS[item.action].title}: better ${item.better} of ${item.tried} ${times(item.tried)}`} />
                  {item.before !== null && <span className="block text-muted-foreground">Strength usually goes from {item.before} to {item.after}.</span>}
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
                {found.recent !== null && (
                  <li>
                    Average strength, last 4 weeks: {found.recent} of 5
                    {found.earlier !== null && ` (the 4 weeks before: ${found.earlier})`}
                    {change === "lower" && ". Lower than the 4 weeks before."}
                    {change === "higher" && ". Higher than the 4 weeks before."}
                    {change === "same" && ". About the same as the 4 weeks before."}
                  </li>
                )}
              </ul>
            ) : (
              <div className="space-y-2 text-sm">
                <p className="text-muted-foreground">
                  Patterns appear after {PATTERN_MINIMUM} check-ins. You have {checkIns}. Check in {Math.max(0, PATTERN_MINIMUM - checkIns)} more {times(Math.max(0, PATTERN_MINIMUM - checkIns))} to see them.
                </p>
                <Meter value={checkIns} max={PATTERN_MINIMUM} label="Check-ins toward your patterns" />
                <Link href="/personal/feel/check-in" className="inline-flex min-h-11 items-center underline underline-offset-4">Check in</Link>
              </div>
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
          <details open={!latest} className="group">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring">
              Rate this month
              <ChevronDown aria-hidden="true" className="size-4 text-muted-foreground transition-transform motion-reduce:transition-none group-open:rotate-180" />
            </summary>
            <form className="space-y-4 pt-2" onSubmit={(event) => {
              event.preventDefault();
              run(async () => {
                const result = await saveRatingAction({ scores });
                if (!result.ok) return setError(result.error);
                setData((all) => ({ ...all, ratings: [result.data, ...all.ratings.filter((r) => r.createdAt.slice(0, 7) !== result.data.createdAt.slice(0, 7))] }));
                setStatus("Saved.");
              });
            }}>
              {RATING_ITEMS.map((item, index) => (
                <fieldset key={item} className="min-w-0">
                  <legend className="mb-2 text-sm font-medium">{item}</legend>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {RATING_LABELS.map((label, value) => (
                      <label key={label} className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border bg-card px-2 py-2 text-center text-sm leading-tight hover:bg-accent has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring">
                        <input
                          type="radio"
                          name={`rating-${index}`}
                          checked={scores[index] === value + 1}
                          onChange={() => setScores((all) => all.map((s, i) => (i === index ? value + 1 : s)))}
                          className="sr-only"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" className="h-11" disabled={scores.includes(0) || pending}>Save rating</Button>
                {scores.includes(0) && <span className="text-sm text-muted-foreground">Answer all five to save.</span>}
              </div>
            </form>
          </details>
          {data.ratings.length > 0 && <Remove what="all ratings" disabled={pending} onConfirm={() => remove("ratings", null)} />}
        </section>
      </div>

      <PracticeLine>
        Saved to your account and not sent to any AI. All your days of showing up are in the <Link href="/personal/log" className="underline">activity log</Link>.
      </PracticeLine>
    </div>
  );
}
