// Adopted design (design-lab, 2026-12-30). Differs on purpose: the night log is one card at the top with the usual times already filled in, a five-step feel scale and a live hours preview, instead of a row of small fields; the last 28 mornings are bars against the goal line; tonight's wind-down ticks are saved per day (they were not before); bedtime has its own Save and says when it saved. Records stay per user, and no AI is used on this page.
"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calendarEvents, downloadCalendar } from "../../tools/reminders/lib/calendar";
import { deleteNightAction, saveNightAction, saveSettingsAction, setWindDownAction, startExperimentAction, toggleExperimentAction } from "../actions";
import { sleepHours, sleepNeed, sleepTrend } from "../lib/body";
import { goalGap, nightBars, setTick, usualTimes } from "../lib/sleep-view";
import { EXPERIMENTS, WIND_DOWN, type ActionResult, type BodyDoc, type SleepNight, type WindDownId } from "../types";
import { SleepStrip } from "./SleepStrip";
import { TwoTap } from "./TwoTap";

const CARD = "space-y-3 rounded-xl border bg-card p-4 sm:p-5";
const QUALITY = [
  ["1", "Very poor"],
  ["2", "Poor"],
  ["3", "Fair"],
  ["4", "Good"],
  ["5", "Very good"],
] as const;

type Notice = { where: "night" | "bedtime"; text: string };

/** Half an hour before the chosen bedtime. */
function windDownTime(bedtime: string): string {
  const minutes = (Number(bedtime.slice(0, 2)) * 60 + Number(bedtime.slice(3)) + 1410) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Start values for the form: that morning's night if logged, else the usual pattern, else a sensible default. */
function startTimes(nights: SleepNight[], date: string) {
  const own = nights.find((night) => night.date === date);
  if (own) return { bed: own.bed, wake: own.wake, quality: own.quality ? String(own.quality) : "" };
  const usual = usualTimes(nights);
  return { bed: usual?.bed ?? "22:30", wake: usual?.wake ?? "06:30", quality: "" };
}

export function SleepCoach({ initial, today }: { initial: BodyDoc; today: string }) {
  const [doc, setDoc] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, startTransition] = useTransition();
  const [start] = useState(() => startTimes(initial.nights, today));
  const [date, setDate] = useState(today);
  const [bed, setBed] = useState(start.bed);
  const [wake, setWake] = useState(start.wake);
  const [quality, setQuality] = useState(start.quality);
  const [bedInput, setBedInput] = useState(initial.settings.bedtime ?? "");

  /** `rollback` is the page as it was before an optimistic change, restored if the save fails. */
  const run = (action: () => Promise<ActionResult<BodyDoc>>, done?: Notice, rollback?: BodyDoc) => {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) {
          if (rollback) setDoc(rollback);
          return setError(result.error);
        }
        setDoc(result.data);
        setNotice(done ?? null);
      } catch {
        if (rollback) setDoc(rollback);
        setError("Could not reach the server. Your entry is still here.");
      }
    });
  };

  /** The tick shows at once; the server confirms it, or the old state comes back with the error. */
  function tickStep(id: WindDownId, checked: boolean) {
    const previous = doc;
    setDoc({ ...doc, windDown: setTick(doc.windDown, today, id, checked) });
    run(() => setWindDownAction(id, checked), undefined, previous);
  }

  /** Picking a date that already has a night loads it, so saving replaces it on purpose. */
  function pickDate(next: string) {
    setDate(next);
    const own = doc.nights.find((night) => night.date === next);
    if (!own) return;
    setBed(own.bed);
    setWake(own.wake);
    setQuality(own.quality ? String(own.quality) : "");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const hours = sleepHours({ bed, wake });
    if (hours === 0) {
      setError("Bed and wake times are the same. Check them.");
      return;
    }
    run(() => saveNightAction({ date, bed, wake, quality: quality ? Number(quality) : null }), { where: "night", text: `Saved: ${hours} hours.` });
  }

  function saveBedtime(event: FormEvent) {
    event.preventDefault();
    run(() => saveSettingsAction({ ...doc.settings, bedtime: bedInput || null }), {
      where: "bedtime",
      text: bedInput ? `Target bedtime saved: ${bedInput}.` : "Target bedtime removed.",
    });
  }

  const need = sleepNeed(doc.settings.age);
  const trend = sleepTrend(doc.nights, today);
  const thisWeek = trend[3];
  const bars = nightBars(doc.nights, today);
  const own = doc.nights.find((night) => night.date === date);
  const formHours = sleepHours({ bed, wake });
  const tonight = doc.windDown.find((day) => day.date === today)?.ids ?? [];
  const experiment = doc.experiment && EXPERIMENTS.find((item) => item.id === doc.experiment?.id);
  const before = doc.experiment ? doc.nights.filter((night) => night.date < doc.experiment!.start).slice(0, 7) : [];
  const during = doc.experiment ? doc.nights.filter((night) => night.date > doc.experiment!.start) : [];
  const average = (list: typeof before) => (list.length ? (list.reduce((sum, night) => sum + sleepHours(night), 0) / list.length).toFixed(1) : null);
  const bedtime = doc.settings.bedtime;
  const reminder = bedtime ? calendarEvents({ every: 1, unit: "days", windowStart: windDownTime(bedtime), windowEnd: windDownTime(bedtime), weekdays: [0, 1, 2, 3, 4, 5, 6] }) : null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Sleep</h1>
          <p className="text-sm text-muted-foreground">
            {doc.settings.age === "teen" ? "Teenagers need about 8 to 10 hours a night (CDC)." : "Adults need 7 or more hours a night (CDC)."} Regular times help most.
          </p>
        </div>
        <Button asChild variant="ghost" className="min-h-11"><Link href="/personal/body">Back to Body</Link></Button>
      </header>
      {error && <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-4">
          <form onSubmit={submit} className={CARD} aria-labelledby="sleep-log">
            <h2 id="sleep-log" className="text-lg font-semibold">Log a night</h2>
            <p className="text-sm text-muted-foreground">&ldquo;Morning of&rdquo; is the day you woke up. The times start from your usual pattern.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-sm font-medium">
                <span className="block">Morning of</span>
                <Input
                  type="date"
                  required
                  max={today}
                  value={date}
                  onChange={(event) => {
                    if (event.target.value) pickDate(event.target.value);
                  }}
                  className="h-11 text-base"
                />
              </label>
              <label className="space-y-1 text-sm font-medium">
                <span className="block">Went to bed</span>
                <Input type="time" required value={bed} onChange={(event) => setBed(event.target.value)} className="h-11 text-base" />
              </label>
              <label className="space-y-1 text-sm font-medium">
                <span className="block">Woke up</span>
                <Input type="time" required value={wake} onChange={(event) => setWake(event.target.value)} className="h-11 text-base" />
              </label>
            </div>
            {own && (
              <p className="rounded-lg border bg-muted/50 p-3 text-sm">
                A night is already logged for {date} ({sleepHours(own)} hours). Saving replaces it.
              </p>
            )}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">
                How did it feel? <span className="font-normal text-muted-foreground">Optional. Leave all unselected to skip.</span>
              </legend>
              <div className="grid grid-cols-5 gap-1.5">
                {QUALITY.map(([value, label]) => (
                  <label
                    key={value}
                    className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border bg-background px-1 text-center text-xs font-medium has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 sm:text-sm"
                  >
                    <input type="radio" name="sleep-feel" value={value} checked={quality === value} onChange={() => setQuality(value)} className="sr-only" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p aria-live="polite" className="text-sm">
                {formHours === 0 ? "Bed and wake times are the same." : <><span className="font-semibold tabular-nums">{formHours} hours.</span> {goalGap(formHours, need)}</>}
              </p>
              <Button type="submit" className="min-h-11 w-full sm:w-auto" disabled={pending}>{pending ? "Saving..." : "Save night"}</Button>
            </div>
            {notice?.where === "night" && (
              <div role="status" className="space-y-1 rounded-lg border p-3 text-sm">
                <p className="font-medium">{notice.text}</p>
                {thisWeek.average !== null && <p>This week: {thisWeek.average} h on {thisWeek.nights} {thisWeek.nights === 1 ? "night" : "nights"}.</p>}
                <p><a href="#sleep-wind-down" className="inline-flex min-h-11 items-center underline underline-offset-4">Plan tonight&apos;s wind-down</a></p>
              </div>
            )}
          </form>

          <section className={CARD} aria-labelledby="sleep-trend">
            <h2 id="sleep-trend" className="text-lg font-semibold">Last 4 weeks</h2>
            <SleepStrip bars={bars} need={need} />
            {!doc.nights.length ? (
              <p className="text-sm">Nothing logged yet. Example: in bed at 23:00 and up at 06:30 is 7.5 hours, and that night appears as a bar.</p>
            ) : (
              <ul className="space-y-2">
                {trend.map((week) => (
                  <li key={week.label} className="space-y-1">
                    <div className="flex flex-wrap justify-between gap-x-3 text-sm">
                      <span>{week.label}</span>
                      <span className="tabular-nums">
                        {week.average === null ? "No nights" : `${week.average} h on ${week.nights} ${week.nights === 1 ? "night" : "nights"}`}
                        {week.spread !== null && ` · bedtimes ${week.spread} min apart`}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {thisWeek.average !== null && thisWeek.average < need && (
              <p className="rounded-lg border bg-muted/50 p-3 text-sm">
                This week is under {need} hours on average. Try an earlier wind-down. If poor sleep goes on for weeks and affects your days, talk to a doctor.
              </p>
            )}
            {doc.nights.length > 0 && (
              <details>
                <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium">Your nights</summary>
                <ul className="divide-y">
                  {doc.nights.slice(0, 28).map((night) => (
                    <li key={night.date} className="flex flex-wrap items-center justify-between gap-2 py-1 text-sm">
                      <span>{night.date}: {night.bed} to {night.wake}, {sleepHours(night)} h</span>
                      <TwoTap text="Delete" confirm={`Tap again to delete ${night.date}`} disabled={pending} onConfirm={() => run(() => deleteNightAction(night.date))} />
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-4">
          <section className={CARD} aria-labelledby="sleep-bedtime-title" id="sleep-bedtime">
            <h2 id="sleep-bedtime-title" className="text-lg font-semibold">Bedtime</h2>
            <form onSubmit={saveBedtime} className="flex flex-wrap items-end gap-3">
              <label className="space-y-1 text-sm font-medium">
                <span className="block">Target bedtime (optional)</span>
                <Input type="time" value={bedInput} disabled={pending} onChange={(event) => setBedInput(event.target.value)} className="h-11 w-36 text-base" />
              </label>
              <Button type="submit" variant="outline" className="min-h-11" disabled={pending}>Save bedtime</Button>
            </form>
            {notice?.where === "bedtime" && <p role="status" className="text-sm font-medium">{notice.text}</p>}
            {bedtime && reminder && (
              <Button variant="outline" className="h-auto min-h-11 gap-2 whitespace-normal" onClick={() => downloadCalendar("Wind down for bed", reminder, "wind-down")}>
                <CalendarPlus aria-hidden="true" />
                Calendar reminder at {windDownTime(bedtime)}
              </Button>
            )}
          </section>

          <section className={CARD} aria-labelledby="sleep-wind-down-title" id="sleep-wind-down">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="sleep-wind-down-title" className="text-lg font-semibold">Tonight&apos;s wind-down</h2>
              <p className="text-sm tabular-nums text-muted-foreground">{tonight.length} of {WIND_DOWN.length} done</p>
            </div>
            <p className="text-sm">{bedtime ? `Start about 30 minutes before ${bedtime}.` : "Set a target bedtime above to get a reminder time."}</p>
            <fieldset className="space-y-1">
              <legend className="sr-only">Tonight&apos;s checklist</legend>
              {WIND_DOWN.map((step) => (
                <label key={step.id} className="flex min-h-11 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="size-5 accent-primary"
                    checked={tonight.includes(step.id)}
                    onChange={(event) => tickStep(step.id, event.target.checked)}
                  />
                  {step.label}
                </label>
              ))}
            </fieldset>
          </section>

          <section className={CARD} aria-labelledby="sleep-experiment">
            <h2 id="sleep-experiment" className="text-lg font-semibold">This week&apos;s experiment</h2>
            {!experiment ? (
              <div className="flex flex-col gap-2">
                <p className="text-sm">Try one change for 5 nights and see what happens.</p>
                {EXPERIMENTS.map((item) => (
                  <Button key={item.id} variant="outline" className="min-h-11" disabled={pending} onClick={() => run(() => startExperimentAction(item.id))}>
                    {item.label}
                  </Button>
                ))}
              </div>
            ) : (
              <>
                <p className="font-medium">{experiment.label}</p>
                <p className="text-sm">{doc.experiment!.done.length} of 5 nights, since {doc.experiment!.start}.</p>
                <Button variant={doc.experiment!.done.includes(today) ? "outline" : "default"} className="min-h-11" disabled={pending} onClick={() => run(toggleExperimentAction)}>
                  {doc.experiment!.done.includes(today) ? "Undo tonight" : "I did it tonight"}
                </Button>
                {average(before) && average(during) && (
                  <p className="text-sm">Average before: {average(before)} h. Since: {average(during)} h. A pattern, not proof.</p>
                )}
                <TwoTap text="End experiment" confirm="Tap again to end it" disabled={pending} onConfirm={() => run(() => startExperimentAction(null))} />
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
