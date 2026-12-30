// Adopted design (design-lab, 2026-12-30). Differs on purpose: a "Today" progress row and a 7-day dot strip sit above the logging cards so progress is visible at a glance; empty states give a real example; the plate habits and water cards keep their own order and layout; the grid stretches cards instead of leaving gaps.
"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { ArrowRight, Check, Circle, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Readiness } from "../../path/lib/readiness";
import {
  addMoveAction,
  addWaterAction,
  deleteBodyDataAction,
  deleteCheckAction,
  deleteMoveAction,
  saveCheckAction,
  saveSettingsAction,
  togglePlateAction,
} from "../actions";
import { areasLoggedToday, nextAction, placement, sleepHours, weekMovement, weekOverview, weeklyMinutesGoal, type DayOverview } from "../lib/body";
import { CHECK_ITEMS, MOVE_KINDS, PLATE_HABITS, type ActionResult, type AgeGroup, type BodyDoc, type CheckId, type MoveKind } from "../types";
import { TwoTap } from "./TwoTap";

const CARD = "space-y-3 rounded-xl border bg-card p-4 sm:p-5";
const SELECT = "min-h-11 rounded-lg border bg-background px-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring";
const KIND_LABEL: Record<MoveKind, string> = { walk: "Walk", cardio: "Run, ride, swim or games", strength: "Strength", mobility: "Stretching" };

export function BodyHome({ initial, today, level }: { initial: BodyDoc; today: string; level: Readiness }) {
  const [doc, setDoc] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<ActionResult<BodyDoc>>, done?: () => void) => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) return setError(result.error);
        setDoc(result.data);
        done?.();
      } catch {
        setError("Could not reach the server. Please try again.");
      }
    });
  };

  const action = nextAction(doc, today, level);
  const week = weekMovement(doc, today);
  const goal = weeklyMinutesGoal(doc.settings.age);
  const water = doc.water.find((item) => item.date === today)?.glasses ?? 0;
  const plate = doc.plate.find((item) => item.date === today)?.ids ?? [];
  const night = doc.nights.find((item) => item.date === today);
  const days = weekOverview(doc, today);
  const todayRow = days[days.length - 1];
  const habitCount = plate.length;
  const totalHabits = PLATE_HABITS.length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Body</h1>
          <p className="text-sm text-muted-foreground">Sleep, movement and food, one small step at a time.</p>
        </div>
        <label className="space-y-1 text-sm font-medium">
          <span className="block">Age group</span>
          <select
            className={SELECT}
            value={doc.settings.age}
            disabled={pending}
            onChange={(event) => run(() => saveSettingsAction({ ...doc.settings, age: event.target.value as AgeGroup }))}
          >
            <option value="adult">18 or over</option>
            <option value="teen">13 to 17</option>
          </select>
        </label>
      </header>

      <section className={CARD} aria-labelledby="body-next">
        <h2 id="body-next" className="text-sm font-medium text-muted-foreground">For today</h2>
        <p className="text-xl font-bold">{action.title}</p>
        <p className="text-sm">{action.why}</p>
        <Button asChild className="min-h-11">
          <Link href={action.href}>
            Start
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <p className="text-xs text-muted-foreground">
          A simple guide, not a medical check. Stop if you feel chest pain, faintness or sharp pain. With a health condition or after a long break, ask a doctor first.
        </p>
      </section>

      <nav aria-label="Today so far" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <TodayLink href="#sleep" label="Sleep" value={night ? `${sleepHours(night)} hours` : "Not logged"} />
        <TodayLink href="#food" label="Water" value={`${water} ${water === 1 ? "glass" : "glasses"}`} />
        <TodayLink href="#food" label="Food habits" value={`${habitCount} of ${totalHabits}`} />
        <TodayLink href="#move" label="Movement" value={`${todayRow.minutes} min`} />
      </nav>

      <WeekStrip days={days} />

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">{error}</p>
      )}

      <div className="grid items-stretch gap-4 lg:grid-cols-2">
        <section id="sleep" className={`${CARD} scroll-mt-24`} aria-labelledby="body-sleep">
          <h2 id="body-sleep" className="text-lg font-semibold">Sleep</h2>
          <p className="text-sm">{night ? `Last night: ${sleepHours(night)} hours.` : "Last night is not logged yet."}</p>
          {!night && <p className="text-xs text-muted-foreground">For example: in bed at 23:00 and up at 07:00 is 8 hours.</p>}
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/personal/body/sleep">{night ? "Sleep trend and bedtime" : "Log last night"}</Link>
          </Button>
        </section>

        <section id="food" className={`${CARD} scroll-mt-24`} aria-labelledby="body-water">
          <h2 id="body-water" className="text-lg font-semibold">Water and food</h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="size-11" aria-label="Remove one glass" disabled={pending || water === 0} onClick={() => run(() => addWaterAction(-1))}>
              <Minus aria-hidden="true" />
            </Button>
            <p role="status" className="min-w-24 text-center font-semibold tabular-nums">{water} {water === 1 ? "glass" : "glasses"}</p>
            <Button variant="outline" className="size-11" aria-label="Add one glass" disabled={pending} onClick={() => run(() => addWaterAction(1))}>
              <Plus aria-hidden="true" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">UK advice is about 6 to 8 glasses of fluid a day, more in heat or when active.</p>
          <ul className="space-y-1">
            {PLATE_HABITS.map((habit) => (
              <li key={habit.id}>
                <Button
                  variant={plate.includes(habit.id) ? "default" : "outline"}
                  aria-pressed={plate.includes(habit.id)}
                  className="h-auto min-h-11 w-full justify-start gap-2 whitespace-normal text-left"
                  disabled={pending}
                  onClick={() => run(() => togglePlateAction(habit.id))}
                >
                  {plate.includes(habit.id) ? <Check aria-hidden="true" /> : <Circle aria-hidden="true" className="text-muted-foreground" />}
                  {habit.label}
                </Button>
              </li>
            ))}
          </ul>
          <Button asChild variant="ghost" className="min-h-11">
            <Link href="/personal/food-diary">Food diary (calories are optional)</Link>
          </Button>
        </section>

        <section id="move" className={`${CARD} scroll-mt-24`} aria-labelledby="body-move">
          <h2 id="body-move" className="text-lg font-semibold">Movement, last 7 days</h2>
          <p className="text-sm">
            <span className="font-semibold tabular-nums">{week.minutes}</span> of about {goal} minutes, and strength on{" "}
            <span className="font-semibold tabular-nums">{week.strengthDays}</span> {week.strengthDays === 1 ? "day" : "days"}.
          </p>
          {week.minutes === 0 && (
            <p className="text-xs text-muted-foreground">For example: a 20 minute walk counts, and so do 15 minutes of stretching.</p>
          )}
          <div className="h-2 rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (week.minutes / goal) * 100)}%` }} />
          </div>
          <p className="text-xs text-muted-foreground">
            {doc.settings.age === "teen"
              ? "WHO: about 60 active minutes a day, with muscle and bone strengthening on 3 days."
              : "WHO: at least 150 moderate minutes a week and strength work on 2 days. Any amount counts."}
          </p>
          <MoveForm today={today} pending={pending} onSave={(move, done) => run(() => addMoveAction(move), done)} />
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="min-h-11"><Link href="/personal/body/timer">Timers</Link></Button>
          </div>
          {doc.moves.length > 0 && (
            <details>
              <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium">Recent entries</summary>
              <ul className="divide-y">
                {doc.moves.slice(0, 10).map((move) => (
                  <li key={move.id} className="flex items-center justify-between gap-2 py-1 text-sm">
                    <span className="min-w-0 break-words">
                      {move.date}: {move.exercise || KIND_LABEL[move.kind]}, {move.minutes} min
                      {move.sets && move.reps ? `, ${move.sets} × ${move.reps}` : ""}
                    </span>
                    <Button variant="ghost" className="size-11 shrink-0" aria-label={`Delete entry of ${move.date}`} disabled={pending} onClick={() => run(() => deleteMoveAction(move.id))}>
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>

        <StartCheck doc={doc} today={today} pending={pending} onSave={(check, done) => run(() => saveCheckAction(check), done)} onDelete={(date) => run(() => deleteCheckAction(date))} />
      </div>

      <section className={CARD}>
        <h2 className="font-semibold">Daily care and your data</h2>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="min-h-11"><Link href="/tools/reminders">Reminders</Link></Button>
          <Button asChild variant="outline" className="min-h-11"><Link href="/path/recovery">How you feel today</Link></Button>
          <TwoTap text="Delete Body data" confirm="Tap again to delete all sleep, water, movement and checks" disabled={pending} onConfirm={() => run(deleteBodyDataAction)} />
        </div>
        <p className="text-xs text-muted-foreground">Saved on this app&apos;s server under your account. Body entries are not sent to an AI on their own. The AI session steps in My Path do get a pace (rest, easy or normal) worked out partly from your sleep and check-ins, so a short night can make them lighter. People who run the server may be able to access its files.</p>
      </section>
    </div>
  );
}

function TodayLink({ href, label, value }: { href: string; label: string; value: string }) {
  return (
    <Link href={href} className="flex min-h-11 flex-col justify-center rounded-lg border bg-card px-3 py-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold tabular-nums">{value}</span>
    </Link>
  );
}

/** Seven days, one dot per daily area (sleep, water, food, movement). Grey dots are simply not logged yet. */
function WeekStrip({ days }: { days: DayOverview[] }) {
  return (
    <section className={CARD} aria-labelledby="body-week">
      <h2 id="body-week" className="text-sm font-medium text-muted-foreground">Your last 7 days</h2>
      <ol className="grid grid-cols-7 gap-1 sm:gap-2">
        {days.map((day, index) => {
          const logged = areasLoggedToday(day);
          const isToday = index === days.length - 1;
          const dots = [day.sleep, day.glasses > 0, day.habits > 0, day.minutes > 0];
          return (
            <li
              key={day.date}
              aria-current={isToday ? "date" : undefined}
              className={`flex flex-col items-center gap-1 rounded-lg border px-0.5 py-2 text-xs ${isToday ? "border-ring" : ""}`}
            >
              <span className="font-medium" aria-hidden="true">{day.weekday}</span>
              <span className="text-muted-foreground tabular-nums" aria-hidden="true">{Number(day.date.slice(8))}</span>
              <span className="flex gap-0.5" aria-hidden="true">
                {dots.map((on, dot) => (
                  <span key={dot} className={`size-2.5 rounded-full border ${on ? "border-primary bg-primary" : "border-muted-foreground"}`} />
                ))}
              </span>
              <span className="tabular-nums" aria-hidden="true">{logged}/4</span>
              <span className="sr-only">
                {day.weekday} {day.date}: {logged} of 4 areas logged. Sleep {day.sleep ? "logged" : "not logged"}, {day.glasses} glasses of water, {day.habits} food habits, {day.minutes} movement minutes.
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-muted-foreground">Each dot is one area: sleep, water, food, movement. A filled dot means logged; an open dot means not logged yet. Missed days are shown plainly, with no penalty.</p>
    </section>
  );
}

type MoveDraft = { date: string; kind: MoveKind; minutes: number; exercise?: string; sets?: number; reps?: number };

function MoveForm({ today, pending, onSave }: { today: string; pending: boolean; onSave: (move: MoveDraft, done: () => void) => void }) {
  const [kind, setKind] = useState<MoveKind>("walk");
  const [minutes, setMinutes] = useState("");
  const [exercise, setExercise] = useState("");
  const [sets, setSets] = useState("");
  const [reps, setReps] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(
      { date: today, kind, minutes: Number(minutes), ...(kind === "strength" ? { exercise, ...(sets ? { sets: Number(sets) } : {}), ...(reps ? { reps: Number(reps) } : {}) } : {}) },
      () => setMinutes(""),
    );
  }

  const number = (label: string, value: string, set: (text: string) => void, max: number, required = false) => (
    <label className="space-y-1 text-sm font-medium">
      <span className="block">{label}</span>
      <Input type="number" inputMode="numeric" min={1} max={max} required={required} value={value} onChange={(event) => set(event.target.value)} className="h-11 w-24 text-base" />
    </label>
  );

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      <label className="space-y-1 text-sm font-medium">
        <span className="block">What</span>
        <select className={SELECT} value={kind} onChange={(event) => setKind(event.target.value as MoveKind)}>
          {MOVE_KINDS.map((item) => <option key={item} value={item}>{KIND_LABEL[item]}</option>)}
        </select>
      </label>
      {number("Minutes", minutes, setMinutes, 600, true)}
      {kind === "strength" && (
        <>
          <label className="space-y-1 text-sm font-medium">
            <span className="block">Exercise</span>
            <Input maxLength={40} value={exercise} onChange={(event) => setExercise(event.target.value)} className="h-11 w-40 text-base" />
          </label>
          {number("Sets", sets, setSets, 20)}
          {number("Reps", reps, setReps, 200)}
        </>
      )}
      <Button type="submit" className="min-h-11" disabled={pending}>Add</Button>
      <p className="w-full text-xs text-muted-foreground">The minutes also go into today&apos;s body log.</p>
    </form>
  );
}

function StartCheck({
  doc,
  today,
  pending,
  onSave,
  onDelete,
}: {
  doc: BodyDoc;
  today: string;
  pending: boolean;
  onSave: (check: { date: string; results: Partial<Record<CheckId, number>> }, done: () => void) => void;
  onDelete: (date: string) => void;
}) {
  const [values, setValues] = useState<Partial<Record<CheckId, string>>>({});
  const [open, setOpen] = useState(false);
  const latest = doc.checks[0];
  const first = doc.checks.at(-1);

  function submit(event: FormEvent) {
    event.preventDefault();
    const results = Object.fromEntries(Object.entries(values).filter(([, text]) => text !== "").map(([id, text]) => [id, Number(text)]));
    onSave({ date: today, results }, () => {
      setValues({});
      setOpen(false);
    });
  }

  return (
    <section id="check" className={`${CARD} scroll-mt-24`} aria-labelledby="body-check">
      <h2 id="body-check" className="text-lg font-semibold">5 minute check</h2>
      {latest ? (
        <>
          <p className="text-sm text-muted-foreground">Last done {latest.date}. Repeat about once a month and compare with yourself only.</p>
          <dl className="space-y-1 text-sm">
            {CHECK_ITEMS.filter((item) => latest.results[item.id] !== undefined).map((item) => (
              <div key={item.id} className="flex justify-between gap-3">
                <dt>{item.label}</dt>
                <dd className="shrink-0 font-semibold tabular-nums">
                  {latest.results[item.id]} {item.unit === "0 to 3" ? "of 3" : item.unit}
                  {first && first !== latest && first.results[item.id] !== undefined && <span className="font-normal text-muted-foreground"> (first: {first.results[item.id]})</span>}
                </dd>
              </div>
            ))}
          </dl>
          <ul className="space-y-1">
            {placement(latest.results).map((item) => (
              <li key={item.title} className="flex min-h-11 items-center gap-2 text-sm">{item.title}</li>
            ))}
          </ul>
          <TwoTap text="Delete this check" confirm={`Tap again to delete the check of ${latest.date}`} disabled={pending} onConfirm={() => onDelete(latest.date)} />
        </>
      ) : (
        <p className="text-sm">Six easy tests to see where you are today. Skip any you like. It is not a score of you.</p>
      )}
      {!open ? (
        <Button variant="outline" className="min-h-11" onClick={() => setOpen(true)}>{latest ? "Do the check again" : "Start the check"}</Button>
      ) : (
        <form onSubmit={submit} className="space-y-3 border-t pt-3">
          <p className="text-sm text-muted-foreground">Warm up with a minute of easy movement. Stop at pain, dizziness or breathlessness that worries you.</p>
          {CHECK_ITEMS.map((item) => (
            <label key={item.id} className="block space-y-1 text-sm font-medium">
              <span className="block">{item.label} ({item.unit})</span>
              <span className="block text-xs font-normal text-muted-foreground">{item.hint}</span>
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                max={item.max}
                value={values[item.id] ?? ""}
                onChange={(event) => setValues({ ...values, [item.id]: event.target.value })}
                className="h-11 w-28 text-base"
              />
            </label>
          ))}
          <Button type="submit" className="min-h-11" disabled={pending}>Save the check</Button>
        </form>
      )}
    </section>
  );
}
