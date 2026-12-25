"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TwoTapDelete } from "../shared/TwoTapDelete";
import { addDriveAction, confirmDriveAction, deleteDriveAction } from "./actions";
import { CONDITIONS, SKILLS, hours, totals, type Drive, type DriveInput } from "./log";

const card = "space-y-3 rounded-xl border border-border bg-card p-4";
const tick = "flex min-h-11 items-center gap-2 text-sm";
const blank = (day: string): DriveInput => ({ day, minutes: 60, conditions: [], skills: [], supervisor: "", note: "", confirmed: false });

function Ticks<T extends string>({ legend, options, value, onChange }: { legend: string; options: readonly T[]; value: T[]; onChange: (next: T[]) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="grid sm:grid-cols-2">
        {options.map((option) => (
          <label key={option} className={tick}>
            <input type="checkbox" className="size-5 accent-primary" checked={value.includes(option)} onChange={(e) => onChange(e.target.checked ? [...value, option] : value.filter((item) => item !== option))} />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function DrivingLog({ initial, today }: { initial: Drive[]; today: string }) {
  const [drives, setDrives] = useState(initial);
  const [form, setForm] = useState<DriveInput>(() => blank(today));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, start] = useTransition();
  const sum = totals(drives);
  const set = (patch: Partial<DriveInput>) => setForm((old) => ({ ...old, ...patch }));

  const run = (action: () => ReturnType<typeof addDriveAction>, done?: () => void) =>
    start(async () => {
      setError("");
      setSaved("");
      try {
        const result = await action();
        if (!result.ok) return setError(result.error);
        setDrives(result.data);
        done?.();
      } catch {
        setError("Could not save. Check your connection and try again.");
      }
    });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    run(() => addDriveAction(form), () => { setForm(blank(today)); setSaved("Drive saved."); });
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Driving practice log</h1>
        <p className="rounded-lg border border-destructive/40 p-3 text-sm"><strong>Never use this while driving.</strong> Fill it in after you have parked, or let a passenger do it later. Rules for learners and supervisors differ by country: check yours.</p>
      </header>
      <dl className="grid grid-cols-3 gap-2 text-sm">
        {([["Total", sum.all], ["Supervisor confirmed", sum.confirmed], ["In the dark", sum.dark]] as const).map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border bg-card p-3"><dt className="text-muted-foreground">{label}</dt><dd className="font-semibold">{hours(value)}</dd></div>
        ))}
      </dl>
      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={submit} className={card}>
          <h2 className="font-semibold">Add a drive</h2>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm">Date<Input type="date" className="h-11" required max={today} value={form.day} onChange={(e) => set({ day: e.target.value })} /></label>
            <label className="text-sm">Minutes<Input type="number" className="h-11" required min={5} max={600} value={form.minutes || ""} onChange={(e) => set({ minutes: Number(e.target.value) })} /></label>
          </div>
          <Ticks legend="Conditions" options={CONDITIONS} value={form.conditions} onChange={(conditions) => set({ conditions })} />
          <Ticks legend="Practised" options={SKILLS} value={form.skills} onChange={(skills) => set({ skills })} />
          <label className="block text-sm">Supervising driver (optional)<Input className="h-11" maxLength={60} value={form.supervisor} onChange={(e) => set({ supervisor: e.target.value })} /></label>
          <label className="block text-sm">What to work on next (optional)<Textarea maxLength={500} value={form.note} onChange={(e) => set({ note: e.target.value })} /></label>
          <label className={tick}><input type="checkbox" className="size-5 accent-primary" checked={form.confirmed} onChange={(e) => set({ confirmed: e.target.checked })} />My supervising driver checked this entry.</label>
          <Button type="submit" className="h-11" disabled={pending}>{pending ? "Saving…" : "Save drive"}</Button>
          <p role="status" className="text-sm text-muted-foreground">{saved}</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <p className="text-xs text-muted-foreground">Kept in your account only. This is your own record, not an official one.</p>
        </form>
        <section aria-label="Past drives" className="space-y-2">
          <h2 className="font-semibold">Past drives</h2>
          {drives.length === 0 && <p className="text-sm text-muted-foreground">No drives yet. For example: 45 minutes, daylight, junctions and parking.</p>}
          {drives.map((drive) => (
            <details key={drive.id} className="rounded-xl border border-border bg-card p-3 text-sm">
              <summary className="min-h-11 cursor-pointer py-2 font-medium">{drive.day} · {hours(drive.minutes)} · {drive.confirmed ? "Confirmed" : "Not confirmed"}</summary>
              <div className="space-y-2">
                <p>{[...drive.conditions, ...drive.skills].join(", ") || "No details."}</p>
                {drive.supervisor && <p>Supervisor: {drive.supervisor}</p>}
                {drive.note && <p className="whitespace-pre-wrap break-words text-muted-foreground">{drive.note}</p>}
                <label className={tick}><input type="checkbox" className="size-5 accent-primary" disabled={pending} checked={drive.confirmed} onChange={(e) => run(() => confirmDriveAction(drive.id, e.target.checked))} />My supervising driver checked this entry.</label>
                <TwoTapDelete name={`the drive on ${drive.day}`} disabled={pending} onDelete={() => run(() => deleteDriveAction(drive.id))} />
              </div>
            </details>
          ))}
        </section>
      </div>
    </div>
  );
}
