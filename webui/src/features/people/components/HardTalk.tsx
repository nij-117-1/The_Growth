"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: plans waiting for an answer come first, and on phones above the long form; each card shows its state without opening; a count line shows progress; saving leads to "Rehearse it"; an example can fill the empty form (nothing is saved until Save); loading names the step; errors keep the text and move into view.

/** Plan a hard conversation in five steps, rehearse it, then come back and say how it went. */
import Link from "next/link";
import { MessageCircleWarning } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/features/common/components/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/features/common/components/states";
import { SafetyNote } from "@/features/gym/feel/components/SafetyNote";
import { suggestsDanger } from "@/features/gym/feel/lib/safety";
import type { ActionResult } from "@/features/gym/types";
import { cn } from "@/lib/utils";
import { deletePlanAction, finishPlanAction, postponePlanAction, savePlanAction } from "../actions";
import { examplePlan, orderPlans, planCounts } from "../lib/hard-talk-view";
import { addDays, isDue, PLAN_FIELDS, type Plan, type PlanInput } from "../lib/model";
import { TwoTapDelete } from "./TwoTapDelete";

const blank = (today: string): PlanInput => ({ about: "", calm: "", them: "", say: "", agree: "", followUpDay: addDays(today, 2) });

function scrollToId(id: string) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
}

export function HardTalk({ initial, today }: { initial: Plan[]; today: string }) {
  const [list, setList] = useState(initial);
  const [form, setForm] = useState<PlanInput>(blank(today));
  const [editing, setEditing] = useState<string | undefined>();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState("");
  const [saved, setSaved] = useState<Plan | undefined>();
  const [pending, startTransition] = useTransition();

  const run = (work: () => Promise<ActionResult<Plan[]>>, done: string, label: string, after?: (data: Plan[]) => void) => {
    setError("");
    setStatus("");
    setSaved(undefined);
    setBusy(label);
    startTransition(async () => {
      try {
        const result = await work();
        if (!result.ok) {
          setError(result.error);
          scrollToId("feedback");
          return;
        }
        setList(result.data);
        setStatus(done);
        after?.(result.data);
      } catch {
        setError("Could not save. Your text is kept. Try again.");
        scrollToId("feedback");
      } finally {
        setBusy("");
      }
    });
  };

  const reset = () => {
    setEditing(undefined);
    setForm(blank(today));
  };
  const danger = suggestsDanger(Object.values(form).join("\n"));
  const counts = planCounts(list, today);
  const ordered = orderPlans(list, today);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <div className="print:hidden">
        <PageHeader
          icon={MessageCircleWarning}
          title="Hard conversation"
          description="Calm down, understand them, find your words, rehearse, then have the talk."
        />
      </div>

      <p className="rounded-xl border bg-card p-3 text-sm print:hidden">
        If you are afraid of this person, or have been hurt or threatened, do not plan to confront them alone. Talk to someone you trust or a local support
        service first. In an emergency call your local emergency number.
      </p>
      {danger && <SafetyNote />}
      {counts.waiting > 0 && (
        <p role="status" className="rounded-xl border border-primary/40 bg-primary/10 p-3 text-sm print:hidden">
          Did you have the talk? {counts.waiting} waiting for you below. “Not yet” is a fine answer.
        </p>
      )}

      <div id="feedback" className="space-y-3 print:hidden">
        {busy && <LoadingState label={busy} />}
        {!busy && error && <ErrorState message={error} />}
        {!busy && !error && status && <p role="status" className="text-sm">{status}</p>}
      </div>

      {saved && (
        <section aria-label="Saved plan" className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/40 bg-primary/10 p-3 text-sm print:hidden">
          <p className="min-w-0 flex-1 basis-56">
            Next step: rehearse what you will say, or leave it. The app asks how it went on {saved.followUpDay}.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild className="h-11">
              <Link href={`/communicate/everyday-talk?plan=${saved.id}`}>Rehearse it</Link>
            </Button>
            <Button type="button" variant="ghost" className="h-11" onClick={() => setSaved(undefined)}>Not now</Button>
          </div>
        </section>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <form
          id="plan-form"
          aria-labelledby="plan-form-title"
          className="space-y-3 rounded-xl border bg-card p-4 print:hidden"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => savePlanAction(form, editing), "Plan saved.", "Saving your plan…", (data) => {
              setSaved(data.find((p) => p.id === (editing ?? data[0]?.id)));
              reset();
            });
          }}
        >
          <h2 id="plan-form-title" className="font-semibold">{editing ? "Edit plan" : "New plan"}</h2>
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
            <Button asChild variant="outline" className="h-11"><Link href="/personal/feel/pause">Calm down: breathe</Link></Button>
          </div>
          <p className="text-xs text-muted-foreground">Saved on your account. Only “Rehearse” sends data to the AI model: the About text is used as the situation, and whatever you type in the rehearsal. The rehearsal replies are AI-generated.</p>
        </form>

        <section aria-labelledby="plans" className={cn("space-y-3", counts.waiting > 0 && "order-first lg:order-none")}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 id="plans" className="font-semibold print:hidden">Your plans</h2>
            {counts.total > 0 && (
              <p className="text-xs text-muted-foreground tabular-nums print:hidden">
                {counts.planned} open · {counts.talked} had the talk
              </p>
            )}
          </div>
          {list.length === 0 && (
            <EmptyState
              icon={MessageCircleWarning}
              title="No plans yet"
              className="print:hidden"
              action={
                <Button type="button" variant="outline" className="h-11" onClick={() => {
                  setForm(examplePlan(form.followUpDay));
                  setEditing(undefined);
                  scrollToId("plan-form");
                }}>
                  Fill the form with an example
                </Button>
              }
            >
              For example: “A friend keeps cancelling and I want to say it matters to me.” Nothing is saved until you press Save.
            </EmptyState>
          )}
          {ordered.map((plan) => {
            const dueNow = isDue(plan, today);
            return (
              <details key={plan.id} open={dueNow || undefined} className={cn("rounded-xl border bg-card print:open:border-0", dueNow && "border-ring")}>
                <summary className="min-h-11 cursor-pointer rounded-xl px-3 py-2 text-sm break-words focus-visible:ring-3 focus-visible:ring-ring">
                  <span className="font-medium">{plan.about}</span>
                  <span className="block text-xs text-muted-foreground">
                    {plan.doneDay ? `Talked on ${plan.doneDay}` : dueNow ? "How did it go?" : `Follow-up ${plan.followUpDay}`}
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
                    <Button type="button" className="h-11" disabled={pending} onClick={() => run(() => finishPlanAction({ id: plan.id, note: notes[plan.id] ?? plan.outcome }), "Saved. Well done for trying.", "Saving your note…")}>
                      {plan.doneDay ? "Save note" : "I had the talk"}
                    </Button>
                    <Button type="button" variant="outline" className="h-11" disabled={pending} onClick={() => run(() => postponePlanAction(plan.id), "I will ask again in two days.", "Moving the follow-up…")}>Not yet</Button>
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
                      setSaved(undefined);
                      scrollToId("plan-form");
                    }}>Edit</Button>
                    <TwoTapDelete what={`plan: ${plan.about}`} disabled={pending} onDelete={() => run(() => deletePlanAction(plan.id), "Plan deleted.", "Deleting…")} />
                  </div>
                </div>
              </details>
            );
          })}
        </section>
      </div>
    </div>
  );
}
