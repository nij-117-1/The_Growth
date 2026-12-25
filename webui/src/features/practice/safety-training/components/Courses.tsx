/** The learner's own list of lessons, courses and certificate dates, with two-tap delete. */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addCourseAction, deleteCourseAction, type CourseResult } from "../actions";
import { COURSE_SKILLS, recordStatus, type CourseInput, type CourseRecord } from "../lib/records";

const EMPTY: CourseInput = { skill: "first-aid", course: "", date: "", attended: false, expires: "", note: "" };

export function Courses({ initial, today }: { initial: CourseRecord[]; today: string }) {
  const [records, setRecords] = useState(initial);
  const [form, setForm] = useState(EMPTY);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(call: () => Promise<CourseResult>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await call();
        if (!result.ok) return setError(result.error);
        setRecords(result.records);
        after?.();
      } catch {
        setError("Could not reach the server. What you typed is still here.");
      }
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(() => addCourseAction(form), () => setForm(EMPTY));
  }

  return (
    <div className="space-y-3">
      <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-card p-3 text-sm">
        <label className="block space-y-1">
          <span className="font-medium">Skill</span>
          <select value={form.skill} onChange={(e) => setForm({ ...form, skill: e.target.value as CourseInput["skill"] })} className="h-11 w-full rounded-md border border-border bg-background px-2">
            {Object.entries(COURSE_SKILLS).map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="font-medium">Course or lesson</span>
          <Input required maxLength={120} value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} className="h-11" />
        </label>
        <label className="block space-y-1">
          <span className="font-medium">Date</span>
          <Input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="h-11" />
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" className="size-5" checked={form.attended} onChange={(e) => setForm({ ...form, attended: e.target.checked })} />
          I attended it
        </label>
        <label className="block space-y-1">
          <span className="font-medium">Certificate expiry (optional)</span>
          <Input type="date" value={form.expires} onChange={(e) => setForm({ ...form, expires: e.target.value })} className="h-11" />
        </label>
        <label className="block space-y-1">
          <span className="font-medium">Private note, for example what the instructor said (optional)</span>
          <Textarea maxLength={500} rows={3} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </label>
        {error ? (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="h-11" disabled={pending}>
          {pending ? "Saving…" : "Save course"}
        </Button>
      </form>

      {records.length === 0 ? <p className="text-sm text-muted-foreground">Nothing yet. For example: “Red Cross first aid, 3 March, booked”.</p> : null}
      <ul className="space-y-2">
        {records.map((r) => (
          <li key={r.id} className="rounded-xl border border-border p-3 text-sm break-words">
            <p className="font-medium">{r.course}</p>
            <p className="text-muted-foreground">
              {COURSE_SKILLS[r.skill]} · {r.date} · {recordStatus(r, today)}
            </p>
            {r.note ? <p>{r.note}</p> : null}
            <Button
              type="button"
              variant="outline"
              className="mt-1 h-11"
              disabled={pending}
              onClick={() => (confirming === r.id ? run(() => deleteCourseAction(r.id), () => setConfirming(null)) : setConfirming(r.id))}
            >
              {confirming === r.id ? `Tap again to delete “${r.course}”` : "Delete"}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
