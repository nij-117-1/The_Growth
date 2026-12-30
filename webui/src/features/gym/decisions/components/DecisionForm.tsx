/** Write-a-decision form. The four things needed to write one come first; the optional two sit behind a disclosure. */
import type { Dispatch, FormEvent, SetStateAction } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SURE, TEXT_MAX } from "../lib/decisions";

export interface DraftForm {
  choice: string;
  options: string;
  expect: string;
  risk: string;
  sure: number;
  followUp: string;
}

export const EMPTY_DRAFT: DraftForm = { choice: "", options: "", expect: "", risk: "", sure: 70, followUp: "" };

/** A real, filled-in example for the empty state. It fills the form; it does not save. */
export const EXAMPLE_DRAFT: Omit<DraftForm, "followUp"> = {
  choice: "I take the evening course, not the weekend one.",
  options: "Weekend course; wait three months.",
  expect: "I attend at least 3 of the first 4 classes.",
  risk: "Work ran late on class days.",
  sure: 70,
};

interface DecisionFormProps {
  form: DraftForm;
  setForm: Dispatch<SetStateAction<DraftForm>>;
  today: string;
  pending: boolean;
  saved: boolean;
  error: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function DecisionForm({ form, setForm, today, pending, saved, error, onSubmit }: DecisionFormProps) {
  const set = <K extends keyof DraftForm>(key: K, value: DraftForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  return (
    <form className="space-y-4 rounded-xl border bg-card p-4" onSubmit={onSubmit}>
      <h2 className="font-semibold">Write down a decision</h2>
      <label className="block space-y-1 text-sm font-medium">
        What are you deciding, and what did you choose?
        <Textarea
          id="decision-choice"
          className="text-base"
          rows={2}
          required
          maxLength={TEXT_MAX}
          placeholder="e.g. I will take the evening course, not the weekend one."
          value={form.choice}
          onChange={(e) => set("choice", e.target.value)}
        />
      </label>
      <label className="block space-y-1 text-sm font-medium">
        What do you expect to happen by the check date?
        <Textarea
          className="text-base"
          rows={2}
          required
          maxLength={TEXT_MAX}
          placeholder="e.g. I attend at least 3 of the first 4 classes."
          value={form.expect}
          onChange={(e) => set("expect", e.target.value)}
        />
      </label>
      <fieldset>
        <legend className="mb-1 text-sm font-medium">How sure are you?</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {SURE.map((value) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border px-2 text-sm focus-within:ring-2 focus-within:ring-ring has-checked:border-primary has-checked:bg-accent"
            >
              <input type="radio" name="sure" className="accent-primary" checked={form.sure === value} onChange={() => set("sure", value)} />
              {value}%
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block space-y-1 text-sm font-medium">
        When will you check what happened?
        <Input type="date" required min={today} className="h-11" value={form.followUp} onChange={(e) => set("followUp", e.target.value)} />
      </label>
      <details className="group rounded-lg border p-3 text-sm">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-medium">
          Add other options or what could go wrong (optional)
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
        </summary>
        <div className="mt-2 space-y-3">
          <label className="block space-y-1 font-medium">
            What else could you do?
            <Textarea
              className="text-base"
              rows={2}
              maxLength={TEXT_MAX}
              placeholder="e.g. Weekend course; wait three months."
              value={form.options}
              onChange={(e) => set("options", e.target.value)}
            />
          </label>
          <label className="block space-y-1 font-medium">
            Imagine it went badly. What was the reason?
            <Textarea
              className="text-base"
              rows={2}
              maxLength={TEXT_MAX}
              placeholder="e.g. Work ran late on class days."
              value={form.risk}
              onChange={(e) => set("risk", e.target.value)}
            />
          </label>
        </div>
      </details>
      <Button type="submit" className="h-11 w-full sm:w-auto" disabled={pending}>
        {pending ? "Saving…" : "Save decision"}
      </Button>
      {saved && <p role="status" className="text-sm">Saved. It will wait here for its date.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
