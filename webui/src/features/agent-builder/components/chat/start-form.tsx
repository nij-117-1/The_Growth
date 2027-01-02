/**
 * The form an agent shows before a new chat. The last answers are remembered in this
 * browser, so running the same tool again takes a few taps.
 */
"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formSubmission, initialValues, isBlank, maxValueChars, missingFields, visibleFields, type FormField } from "../../lib/start-form";

/** The dropdown entry that opens a text box for a value of the user's own. */
const OTHER = "__other__";

const storageKey = (agentId: string) => `agent-form.last.${agentId}`;

function lastAnswers(agentId: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(storageKey(agentId)) ?? "{}");
    return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export type FormSubmission = ReturnType<typeof formSubmission>;

interface StartFormProps {
  agentId: string;
  fields: FormField[];
  onStart: (submission: FormSubmission) => void;
  /** Closes the form, to type in the chat instead. */
  onSkip: () => void;
}

export function StartForm({ agentId, fields, onStart, onSkip }: StartFormProps) {
  const id = useId();
  const [values, setValues] = useState(() => initialValues(fields, lastAnswers(agentId)));
  const [custom, setCustom] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(fields.map((field) => [field.key, Boolean(field.allowCustom && values[field.key] && !field.options?.includes(values[field.key]))])),
  );
  const [attempted, setAttempted] = useState(false);
  const [sent, setSent] = useState(false);
  const shown = visibleFields(fields, values);
  const blank = isBlank(fields, values);
  const missing = attempted ? missingFields(fields, values) : [];
  const set = (key: string, value: string) => setValues((current) => ({ ...current, [key]: value }));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sent) return;
    setAttempted(true);
    const first = missingFields(fields, values)[0];
    if (first) {
      document.getElementById(`${id}-${first.key}`)?.focus();
      return;
    }
    if (blank) return;
    try {
      window.localStorage.setItem(storageKey(agentId), JSON.stringify(values));
    } catch {
      // Private browsing: the form still works, it just starts empty next time.
    }
    setSent(true);
    onStart(formSubmission(fields, values));
  }

  function control(field: FormField) {
    const shared = {
      id: `${id}-${field.key}`,
      required: field.required,
      "aria-invalid": missing.includes(field) || undefined,
    };
    const typed = { ...shared, value: values[field.key] ?? "", placeholder: field.placeholder, maxLength: maxValueChars(field), className: "text-base md:text-sm" };
    if (field.type === "long") return <Textarea {...typed} rows={3} onChange={(event) => set(field.key, event.target.value)} />;
    if (field.type !== "select") {
      return <Input {...typed} type={field.type === "number" ? "number" : "text"} inputMode={field.type === "number" ? "decimal" : undefined} className="h-11 text-base md:h-9 md:text-sm" onChange={(event) => set(field.key, event.target.value)} />;
    }
    return (
      <div className="space-y-2">
        <select
          {...shared}
          value={custom[field.key] ? OTHER : (values[field.key] ?? "")}
          onChange={(event) => {
            const other = event.target.value === OTHER;
            setCustom((current) => ({ ...current, [field.key]: other }));
            set(field.key, other ? "" : event.target.value);
          }}
          className="h-11 w-full rounded-md border border-input bg-background px-2 text-base focus-visible:ring-2 focus-visible:ring-ring md:h-9 md:text-sm"
        >
          <option value="">Choose…</option>
          {field.options?.map((option) => <option key={option} value={option}>{option}</option>)}
          {field.allowCustom && <option value={OTHER}>Other (type your own)</option>}
        </select>
        {custom[field.key] && (
          <Input aria-label={`${field.label}: your own`} value={values[field.key] ?? ""} maxLength={maxValueChars(field)} className="h-11 text-base md:h-9 md:text-sm" onChange={(event) => set(field.key, event.target.value)} />
        )}
      </div>
    );
  }

  function row(field: FormField) {
    return (
      <div key={field.key} className="space-y-1.5">
        <Label htmlFor={`${id}-${field.key}`}>
          {field.label}
          {!field.required && <span className="font-normal text-muted-foreground"> (optional)</span>}
        </Label>
        {control(field)}
        {missing.includes(field) && <p role="alert" className="text-xs text-destructive">Fill this in to start.</p>}
      </div>
    );
  }

  const more = shown.filter((field) => field.more);

  return (
    <form onSubmit={submit} noValidate className="w-full max-w-xl shrink-0 space-y-4 rounded-xl border bg-card p-4 text-left">
      {shown.filter((field) => !field.more).map(row)}
      {more.length > 0 && (
        <details className="rounded-md border px-3">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">More options</summary>
          <div className="space-y-4 pb-3">{more.map(row)}</div>
        </details>
      )}
      <Button type="submit" className="h-11 w-full md:h-9" disabled={sent || blank}>{sent ? "Starting…" : "Start"}</Button>
      <Button type="button" variant="ghost" className="h-11 w-full md:h-9" disabled={sent} onClick={onSkip}>Skip and chat directly</Button>
      <p className="text-xs text-muted-foreground">{blank ? "Fill in a field to start. " : ""}What you enter is sent to the AI model.</p>
    </form>
  );
}
