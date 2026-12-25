"use client";

import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Metric } from "../../types";
import { saveMetricAction } from "../actions";
import { editText, kindOf, PERCENT_UNIT, SCORE_LIMITS, TIME_UNIT, type ValueKind } from "../lib/values";

const KINDS: { id: ValueKind; label: string }[] = [
  { id: "number", label: "A number" },
  { id: "time", label: "A time" },
  { id: "percent", label: "A percent" },
];

function Choices<T extends string>({ legend, name, options, value, onChange }: {
  legend: string;
  name: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <fieldset className="space-y-1">
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 has-checked:border-primary has-checked:bg-muted">
            <input type="radio" name={name} className="accent-primary" checked={value === option.id} onChange={() => onChange(option.id)} />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Creates a measure, or edits `metric` when given. The unit cannot change later. */
export function MeasureForm({ pathId, metric, onDone, onCancel }: {
  pathId: string;
  metric?: Metric;
  onDone: (id: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(metric?.name ?? "");
  const [kind, setKind] = useState<ValueKind>(metric ? kindOf(metric.unit) : "number");
  const [customUnit, setCustomUnit] = useState(metric && kindOf(metric.unit) === "number" ? metric.unit : "");
  const [better, setBetter] = useState<Metric["better"]>(metric?.better ?? "higher");
  const [target, setTarget] = useState(metric && metric.target !== null ? editText(metric.target, metric.unit) : "");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const uid = useId();
  const unit = metric?.unit ?? (kind === "time" ? TIME_UNIT : kind === "percent" ? PERCENT_UNIT : customUnit);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      const result = await saveMetricAction({ pathId, id: metric?.id, name, unit, better, target }).catch(() => ({
        ok: false as const,
        error: "That could not be saved. Check your connection and try again.",
      }));
      if (result.ok) onDone(result.data);
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-xl border border-border bg-card p-4">
      <h2 className="text-lg font-semibold">{metric ? `Change “${metric.name}”` : "New measure"}</h2>
      <div className="space-y-1">
        <label htmlFor={`${uid}-name`} className="text-sm font-medium">
          What do you want to measure?
        </label>
        <Input id={`${uid}-name`} className="min-h-11" value={name} maxLength={SCORE_LIMITS.name} autoFocus onChange={(event) => setName(event.target.value)} />
      </div>
      {!metric && (
        <Choices
          legend="What kind of result is it?"
          name={`${uid}-kind`}
          options={KINDS}
          value={kind}
          onChange={(next) => {
            setKind(next);
            setTarget("");
            if (next === "time") setBetter("lower");
            if (next === "percent") setBetter("higher");
          }}
        />
      )}
      {!metric && kind === "number" && (
        <div className="space-y-1">
          <label htmlFor={`${uid}-unit`} className="text-sm font-medium">
            Unit <span className="font-normal text-muted-foreground">(optional, like m, pages or dishes)</span>
          </label>
          <Input id={`${uid}-unit`} className="min-h-11" value={customUnit} maxLength={SCORE_LIMITS.unit} onChange={(event) => setCustomUnit(event.target.value)} />
        </div>
      )}
      <Choices
        legend="Which is better?"
        name={`${uid}-better`}
        options={[
          { id: "higher", label: kind === "time" ? "Longer time" : "Higher" },
          { id: "lower", label: kind === "time" ? "Shorter time" : "Lower" },
        ]}
        value={better}
        onChange={setBetter}
      />
      <div className="space-y-1">
        <label htmlFor={`${uid}-target`} className="text-sm font-medium">
          Target <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <Input
          id={`${uid}-target`}
          className="min-h-11"
          value={target}
          maxLength={SCORE_LIMITS.value}
          placeholder={kind === "time" ? "Example: 2:00" : undefined}
          onChange={(event) => setTarget(event.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" className="min-h-11" disabled={pending}>
          {pending ? "Saving…" : metric ? "Save changes" : "Add measure"}
        </Button>
        <Button type="button" variant="outline" className="min-h-11" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
