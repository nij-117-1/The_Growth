"use client";

/** Plan a hard conversation in five steps, rehearse it, then come back and say how it went. */
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SafetyNote } from "@/features/gym/feel/components/SafetyNote";
import { suggestsDanger } from "@/features/gym/feel/lib/safety";
import type { ActionResult } from "@/features/gym/types";
import { deletePlanAction, finishPlanAction, postponePlanAction, savePlanAction } from "../actions";
import { addDays, isDue, PLAN_FIELDS, type Plan, type PlanInput } from "../lib/model";
import { TwoTapDelete } from "./TwoTapDelete";

const blank = (today: string): PlanInput => ({ about: "", calm: "", them: "", say: "", agree: "", followUpDay: addDays(today, 2) });

export function HardTalk({ initial, today }: { initial: Plan[]; today: string }) {
  const [list, setList] = useState(initial);
  const [form, setForm] = useState<PlanInput>(blank(today));
  const [editing, setEditing] = useState<string | undefined>();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();

  const run = (work: () => Promise<ActionResult<Plan[]>>, done: string, after?: () => void) => {
    setError("");
    setStatus("");
    startTransition(async () => {
      try {
        const result = await work();
        if (!result.ok) return setError(result.error);
        setList(result.data);
        setStatus(done);
        after?.();
      } catch {
        setError("Could not save. Your text is kept. Try again.");
      }
    });
  };

  const reset = () => {
    setEditing(undefined);
    setForm(blank(today));
  };
  const danger = suggestsDanger(Object.values(form).join("\n"));
  const due = list.filter((plan) => isDue(plan, today));

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <header className="print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">Hard conversation</h1>
        <p className="text-sm text-muted-foreground">Calm down, understand them, find your words, rehearse, then have the talk.</p>
      </header>

      <p className="text-sm print:hidden">
        If you are afraid of this person, or have been hurt or threatened, do not plan to confront them alone. Talk to someone you trust or a local support
        service first. In an emergency call your local emergency number.
      </p>
      {danger && <SafetyNote />}
      {due.length > 0 && (
        <p role="status" className="rounded-xl border border-ring bg-accent p-3 text-sm text-accent-foreground print:hidden">
          Did you have the talk? {due.length} waiting for you below. “Not yet” is a fine answer.
        </p>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <form
          className="space-y-3 rounded-xl border bg-card p-4 print:hidden"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => savePlanAction(form, editing), "Plan saved.", reset);
          }}
        >
          <h2 className="font-semibold">{editing ? "Edit plan" : "New plan"}</h2>
          {PLAN_FIELDS.map((field, index) => (
            <label key={field.id} className="block space-y-1 text-sm font-medium">
              {index + 1}. {field.label}
              <Textarea
                value={form[field.id]}
                maxLength={600}
                required={field.id === "about"}
                placeholder={field.hint}
                className="text-base"
                onChange={(e) => setForm({ ...form, [field.id]: e.target.value })}
              />
            </label>
          ))}
          <label className="block space-y-1 text-sm font-medium">
            Ask me how it went on
            <Input type="date" value={form.followUpDay} min={today} required className="h-11 text-base" onChange={(e) => setForm({ ...form, followUpDay: e.target.value })} />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="h-11" disabled={pending || !form.about.trim()}>{pending ? "Saving…" : "Save plan"}</Button>
            {editing && <Button type="button" variant="ghost" className="h-11" onClick={reset}>Cancel edit</Button>}
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <Button asChild variant="outline" className="h-11"><Link href="/wellbeing/feel/pause">Calm down: breathe</Link></Button>
          </div>
          <p className="text-xs text-muted-foreground">Saved on your account. Only “Rehearse” sends data to the AI model: the About text is used as the situation, and whatever you type in the rehearsal. The rehearsal replies are AI-generated.</p>
        </form>

        <section aria-labelledby="plans" className="space-y-3">
          <h2 id="plans" className="font-semibold print:hidden">Your plans</h2>
          {list.length === 0 && (
            <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground print:hidden">
              No plans yet. For example: “A friend keeps cancelling and I want to say it matters to me.”
            </p>
          )}
          {list.map((plan) => (
            <details key={plan.id} open={isDue(plan, today) || undefined} className="rounded-xl border bg-card print:open:border-0">
              <summary className="min-h-11 cursor-pointer rounded-xl px-3 py-2 text-sm break-words focus-visible:ring-3 focus-visible:ring-ring">
                <span className="font-medium">{plan.about}</span>
                <span className="block text-xs text-muted-foreground">
                  {plan.doneDay ? `Talked on ${plan.doneDay}` : isDue(plan, today) ? "How did it go?" : `Follow-up ${plan.followUpDay}`}
                </span>
              </summary>
              <div className="space-y-3 border-t p-3 text-sm">
                {PLAN_FIELDS.slice(1).map((field) => plan[field.id] && (
                  <div key={field.id}>
                    <h3 className="font-medium">{field.label}</h3>
                    <p className="whitespace-pre-wrap break-words text-muted-foreground">{plan[field.id]}</p>
                  </div>
                ))}
                <label className="block space-y-1 font-medium print:hidden">
                  What happened? (optional, private)
                  <Textarea value={notes[plan.id] ?? plan.outcome} maxLength={1000} className="text-base" onChange={(e) => setNotes({ ...notes, [plan.id]: e.target.value })} />
                </label>
                <div className="flex flex-wrap gap-2 print:hidden">
                  <Button type="button" className="h-11" disabled={pending} onClick={() => run(() => finishPlanAction({ id: plan.id, note: notes[plan.id] ?? plan.outcome }), "Saved. Well done for trying.")}>
                    {plan.doneDay ? "Save note" : "I had the talk"}
                  </Button>
                  <Button type="button" variant="outline" className="h-11" disabled={pending} onClick={() => run(() => postponePlanAction(plan.id), "I will ask again in two days.")}>Not yet</Button>
                  <Button asChild variant="outline" className="h-11"><Link href={`/communicate/everyday-talk?plan=${plan.id}`}>Rehearse</Link></Button>
                  <Button type="button" variant="ghost" className="h-11" onClick={(e) => {
                    const box = e.currentTarget.closest("details");
                    if (box) box.open = true;
                    window.print();
                  }}>Print</Button>
                  <Button type="button" variant="ghost" className="h-11" onClick={() => {
                    const { about, calm, them, say, agree, followUpDay } = plan;
                    setEditing(plan.id);
                    setForm({ about, calm, them, say, agree, followUpDay });
                    window.scrollTo({ top: 0 });
                  }}>Edit</Button>
                  <TwoTapDelete what={`plan: ${plan.about}`} disabled={pending} onDelete={() => run(() => deletePlanAction(plan.id), "Plan deleted.")} />
                </div>
              </div>
            </details>
          ))}
        </section>
      </div>
      <p role="status" className="text-sm print:hidden">{status}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
