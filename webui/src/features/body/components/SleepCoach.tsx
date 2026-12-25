"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calendarEvents, downloadCalendar } from "../../tools/reminders/lib/calendar";
import { deleteNightAction, saveNightAction, saveSettingsAction, startExperimentAction, toggleExperimentAction } from "../actions";
import { sleepHours, sleepNeed, sleepTrend } from "../lib/body";
import { EXPERIMENTS, type ActionResult, type BodyDoc } from "../types";
import { TwoTap } from "./TwoTap";

const CARD = "space-y-3 rounded-xl border bg-card p-4 sm:p-5";
const WIND_DOWN = ["Screens away", "Lights low", "Room cool, dark and quiet", "Tomorrow's things ready", "Something calm: read, stretch or breathe"];

/** Half an hour before the chosen bedtime. */
function windDownTime(bedtime: string): string {
  const minutes = (Number(bedtime.slice(0, 2)) * 60 + Number(bedtime.slice(3)) + 1410) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function SleepCoach({ initial, today }: { initial: BodyDoc; today: string }) {
  const [doc, setDoc] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const last = doc.nights.find((night) => night.date === today) ?? doc.nights[0];
  const [date, setDate] = useState(today);
  const [bed, setBed] = useState(last?.bed ?? "22:30");
  const [wake, setWake] = useState(last?.wake ?? "06:30");
  const [quality, setQuality] = useState("");

  const run = (action: () => Promise<ActionResult<BodyDoc>>, done?: string) => {
    setError(null);
    setSaved(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) return setError(result.error);
        setDoc(result.data);
        setSaved(done ?? null);
      } catch {
        setError("Could not reach the server. Your entry is still here.");
      }
    });
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    run(() => saveNightAction({ date, bed, wake, quality: quality ? Number(quality) : null }), `Saved: ${sleepHours({ bed, wake })} hours.`);
  }

  const need = sleepNeed(doc.settings.age);
  const trend = sleepTrend(doc.nights, today);
  const thisWeek = trend[3];
  const experiment = doc.experiment && EXPERIMENTS.find((item) => item.id === doc.experiment?.id);
  const before = doc.experiment ? doc.nights.filter((night) => night.date < doc.experiment!.start).slice(0, 7) : [];
  const during = doc.experiment ? doc.nights.filter((night) => night.date > doc.experiment!.start) : [];
  const average = (list: typeof before) => (list.length ? (list.reduce((sum, night) => sum + sleepHours(night), 0) / list.length).toFixed(1) : null);
  const bedtime = doc.settings.bedtime;
  const reminder = bedtime ? calendarEvents({ every: 1, unit: "days", windowStart: windDownTime(bedtime), windowEnd: windDownTime(bedtime), weekdays: [0, 1, 2, 3, 4, 5, 6] }) : null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Sleep</h1>
        <p className="text-sm text-muted-foreground">
          {doc.settings.age === "teen" ? "Teenagers need about 8 to 10 hours a night (CDC)." : "Adults need 7 or more hours a night (CDC)."} Regular times help most.
        </p>
      </header>
      {error && <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-4">
          <form onSubmit={submit} className={CARD}>
            <h2 className="text-lg font-semibold">Log a night</h2>
            <div className="flex flex-wrap items-end gap-3">
              <label className="space-y-1 text-sm font-medium">
                <span className="block">Morning of</span>
                <Input type="date" required max={today} value={date} onChange={(event) => setDate(event.target.value)} className="h-11 w-44 text-base" />
              </label>
              <label className="space-y-1 text-sm font-medium">
                <span className="block">Went to bed</span>
                <Input type="time" required value={bed} onChange={(event) => setBed(event.target.value)} className="h-11 w-32 text-base" />
              </label>
              <label className="space-y-1 text-sm font-medium">
                <span className="block">Woke up</span>
                <Input type="time" required value={wake} onChange={(event) => setWake(event.target.value)} className="h-11 w-32 text-base" />
              </label>
              <label className="space-y-1 text-sm font-medium">
                <span className="block">How it felt</span>
                <select value={quality} onChange={(event) => setQuality(event.target.value)} className="h-11 rounded-lg border bg-background px-2 text-base">
                  <option value="">Skip</option>
                  <option value="1">Very poor</option>
                  <option value="2">Poor</option>
                  <option value="3">Fair</option>
                  <option value="4">Good</option>
                  <option value="5">Very good</option>
                </select>
              </label>
              <Button type="submit" className="min-h-11" disabled={pending}>{pending ? "Saving..." : "Save night"}</Button>
            </div>
            {saved && <p role="status" className="text-sm font-medium">{saved}</p>}
          </form>

          <section className={CARD} aria-labelledby="sleep-trend">
            <h2 id="sleep-trend" className="text-lg font-semibold">Last 4 weeks</h2>
            {!doc.nights.length ? (
              <p className="text-sm">Log a night and your weekly average appears here, for example 7.5 hours with bedtimes 40 minutes apart.</p>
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
                    <div className="h-2 rounded-full bg-muted" aria-hidden="true">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, ((week.average ?? 0) / 10) * 100)}%` }} />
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
          <section className={CARD} aria-labelledby="sleep-bedtime">
            <h2 id="sleep-bedtime" className="text-lg font-semibold">Bedtime and wind-down</h2>
            <label className="block space-y-1 text-sm font-medium">
              <span className="block">Target bedtime (optional)</span>
              <Input
                type="time"
                defaultValue={bedtime ?? ""}
                disabled={pending}
                onBlur={(event) => event.target.value !== (bedtime ?? "") && run(() => saveSettingsAction({ ...doc.settings, bedtime: event.target.value || null }))}
                className="h-11 w-32 text-base"
              />
            </label>
            {bedtime && reminder && (
              <Button variant="outline" className="h-auto min-h-11 gap-2 whitespace-normal" onClick={() => downloadCalendar("Wind down for bed", reminder, "wind-down")}>
                <CalendarPlus aria-hidden="true" />
                Calendar reminder at {windDownTime(bedtime)}
              </Button>
            )}
            <fieldset className="space-y-1">
              <legend className="text-sm font-medium">Tonight&apos;s checklist</legend>
              {WIND_DOWN.map((item) => (
                <label key={item} className="flex min-h-11 items-center gap-3 text-sm">
                  <input type="checkbox" className="size-5 accent-primary" />
                  {item}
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
          <Button asChild variant="ghost" className="min-h-11"><Link href="/skills/sleep">Sleep steps</Link></Button>
          <Button asChild variant="ghost" className="min-h-11"><Link href="/body">Back to Body</Link></Button>
        </div>
      </div>
    </div>
  );
}
