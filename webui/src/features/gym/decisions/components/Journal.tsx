"use client";
/** Write a decision, come back on the date, say what really happened. */
import { Scale } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/features/common/components/states";
import { cn } from "@/lib/utils";
import { addDecisionAction } from "../actions";
import type { Decision } from "../lib/decisions";
import { calibration, groupDecisions } from "../lib/sections";
import { Calibration } from "./Calibration";
import { DecisionCard } from "./DecisionCard";
import { DecisionForm, EMPTY_DRAFT, EXAMPLE_DRAFT, type DraftForm } from "./DecisionForm";

function Group({ title, items, today, onChecked }: { title: string; items: Decision[]; today: string; onChecked: (message: string) => void }) {
  return (
    <section aria-label={title} className="space-y-2">
      <h2 className="font-semibold">{title}</h2>
      <ul className="space-y-3">
        {items.map((d) => (
          <DecisionCard key={d.id} d={d} today={today} onChecked={onChecked} />
        ))}
      </ul>
    </section>
  );
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the write form shows the four required parts first and folds the two optional ones; decisions are grouped as Ready to check, Waiting and Checked, so the next action is at the top; on phones, decisions ready to check come above the form; the empty state fills the form with a real example (it does not save); the "Check what happened" form opens on the card that is due; a calibration summary appears after three checks.
export function Journal({ decisions, today }: { decisions: Decision[]; today: string }) {
  const [form, setForm] = useState<DraftForm>(EMPTY_DRAFT);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();
  const { ready, waiting, checked } = groupDecisions(decisions, today);

  const useExample = () => {
    setForm((f) => ({ ...EXAMPLE_DRAFT, followUp: f.followUp }));
    setError("");
    setSaved(false);
    document.getElementById("decision-choice")?.focus();
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <DecisionForm
        form={form}
        setForm={setForm}
        today={today}
        pending={pending}
        saved={saved}
        error={error}
        onSubmit={(event) => {
          event.preventDefault();
          setError("");
          setSaved(false);
          setNotice("");
          startTransition(async () => {
            const result = await addDecisionAction({ id: crypto.randomUUID(), ...form }).catch(() => ({ ok: false as const, error: "Could not save. Your text is still here, so try again." }));
            if (!result.ok) return setError(result.error);
            setForm(EMPTY_DRAFT);
            setSaved(true);
          });
        }}
      />
      <section aria-label="Your decisions" className={cn("space-y-5", ready.length > 0 && "order-first lg:order-none")}>
        {notice && <p role="status" className="text-sm font-medium">{notice}</p>}
        {decisions.length === 0 ? (
          <EmptyState
            icon={Scale}
            title="No decisions written yet"
            action={
              <Button type="button" variant="outline" className="h-11" onClick={useExample}>
                Use this example
              </Button>
            }
          >
            <p>Start with a small one, such as what to cook for guests. Example:</p>
            <p className="mt-2 text-left text-foreground">
              <span className="font-medium">Choice:</span> {EXAMPLE_DRAFT.choice}
              <br />
              <span className="font-medium">Expect:</span> {EXAMPLE_DRAFT.expect}
            </p>
          </EmptyState>
        ) : (
          <>
            {ready.length > 0 && <Group title="Ready to check" items={ready} today={today} onChecked={setNotice} />}
            <Calibration stats={calibration(decisions)} />
            {waiting.length > 0 && <Group title="Waiting for their date" items={waiting} today={today} onChecked={setNotice} />}
            {checked.length > 0 && <Group title="Checked" items={checked} today={today} onChecked={setNotice} />}
          </>
        )}
      </section>
    </div>
  );
}
