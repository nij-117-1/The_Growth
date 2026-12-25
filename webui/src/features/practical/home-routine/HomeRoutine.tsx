"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { addReminderAction } from "@/features/tools/reminders/actions";

const ROUTINE: { when: string; jobs: string[] }[] = [
  { when: "Most days (10 minutes)", jobs: ["Wash up and wipe the worktops", "Put things back where they live", "Empty a full kitchen bin"] },
  { when: "Once a week", jobs: ["Clean the toilet, basin and bath or shower", "Vacuum or sweep, then mop hard floors", "Change towels, wash clothes", "Clear old food from the fridge"] },
  { when: "Once a month", jobs: ["Change bedding if you have not already", "Clean the oven or hob and the washing machine seal", "Test smoke and carbon monoxide alarms", "Look for damp, mould and leaks under sinks"] },
];

export function HomeRoutine() {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const add = () =>
    start(async () => {
      setError("");
      try {
        const result = await addReminderAction({ name: "Weekly home clean", every: "7", unit: "days", windowStart: "09:00", windowEnd: "18:00", weekdays: [0, 1, 2, 3, 4, 5, 6] });
        if (result.ok) setStatus("Weekly reminder added.");
        else setError(result.error);
      } catch {
        setError("Could not add the reminder. Try again.");
      }
    });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Home routine</h1>
        <p className="text-sm text-muted-foreground">A starting plan. Change it to fit your home. Never mix bleach with other cleaners, and open a window.</p>
      </header>
      {ROUTINE.map((group) => (
        <section key={group.when} className="rounded-xl border border-border bg-card p-4">
          <h2 className="font-semibold">{group.when}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{group.jobs.map((job) => <li key={job}>{job}</li>)}</ul>
        </section>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button className="h-11" disabled={pending || status !== ""} onClick={add}>{pending ? "Adding…" : "Add a weekly reminder"}</Button>
        <Button asChild variant="outline" className="h-11"><Link href="/tools/reminders">My reminders</Link></Button>
      </div>
      <p role="status" className="text-sm text-muted-foreground">{status}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
