/** Lets an agent's owner design the form shown before a new chat. */
"use client";

import { useRef } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FORM_FIELD_TYPES, FORM_LIMITS, type FormField, type FormFieldType } from "../../lib/start-form";

const selectClass = "h-11 w-full rounded-md border border-input bg-background px-2 text-base focus-visible:ring-2 focus-visible:ring-ring md:h-9 md:text-sm";
const inputClass = "h-11 text-base md:h-9 md:text-sm";

function Check({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm md:min-h-8">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="size-5 shrink-0 accent-primary sm:size-4" />
      {label}
    </label>
  );
}

interface StartFormFieldProps {
  value: FormField[];
  onChange: (fields: FormField[]) => void;
  maxFields?: number;
  /** For a place that has its own heading. */
  hideHeading?: boolean;
}

export function StartFormField({ value, onChange, maxFields = FORM_LIMITS.fields, hideHeading }: StartFormFieldProps) {
  // A new field gets no key until it is saved, so the rows need ids of their own.
  const ids = useRef<string[]>([]);
  while (ids.current.length < value.length) ids.current.push(crypto.randomUUID());

  const patch = (index: number, changes: Partial<FormField>) => onChange(value.map((field, i) => (i === index ? { ...field, ...changes } : field)));

  function move(from: number, to: number) {
    const next = [...value];
    [next[from], next[to]] = [next[to], next[from]];
    [ids.current[from], ids.current[to]] = [ids.current[to], ids.current[from]];
    onChange(next);
  }

  function remove(index: number) {
    ids.current.splice(index, 1);
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-2">
      {!hideHeading && (
        <div>
          <h3 className="text-sm font-medium">Start form (optional)</h3>
          <p className="text-xs text-muted-foreground">Asked before a new chat. The answers are sent as the first message.</p>
        </div>
      )}
      {value.map((field, index) => {
        const id = ids.current[index];
        return (
          <fieldset key={id} className="space-y-3 rounded-md border p-3">
            <legend className="px-1 text-xs text-muted-foreground">Field {index + 1}</legend>
            {field.when && (
              <p className="text-xs text-muted-foreground">
                Shown only when “{value.find((other) => other.key === field.when?.key)?.label}” is “{field.when.is}”.
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-label`}>Label</Label>
                <Input id={`${id}-label`} className={inputClass} value={field.label} maxLength={FORM_LIMITS.labelChars} placeholder="e.g. What is the post about?" onChange={(event) => patch(index, { label: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-type`}>Type</Label>
                <select id={`${id}-type`} className={selectClass} value={field.type} onChange={(event) => patch(index, { type: event.target.value as FormFieldType })}>
                  {FORM_FIELD_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                </select>
              </div>
            </div>
            {field.type === "select" ? (
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-options`}>Choices, one per line</Label>
                <Textarea id={`${id}-options`} rows={3} className="text-base md:text-sm" value={(field.options ?? []).join("\n")} onChange={(event) => patch(index, { options: event.target.value.split("\n") })} />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-placeholder`}>Hint inside the box (optional)</Label>
                <Input id={`${id}-placeholder`} className={inputClass} value={field.placeholder ?? ""} maxLength={FORM_LIMITS.placeholderChars} onChange={(event) => patch(index, { placeholder: event.target.value })} />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-default`}>Filled in already (optional)</Label>
              <Input id={`${id}-default`} className={inputClass} value={field.defaultValue ?? ""} onChange={(event) => patch(index, { defaultValue: event.target.value })} />
            </div>
            <div className="flex flex-wrap gap-x-5">
              <Check label="Required" checked={field.required === true} onChange={(required) => patch(index, required ? { required, more: false } : { required })} />
              <Check label="Under More options" checked={field.more === true} disabled={field.required} onChange={(more) => patch(index, { more })} />
              <Check label="Keep for the whole chat" checked={field.keep === true} onChange={(keep) => patch(index, { keep })} />
              {field.type === "select" && <Check label="Allow own value" checked={field.allowCustom === true} onChange={(allowCustom) => patch(index, { allowCustom })} />}
            </div>
            <div className="flex justify-end gap-1">
              <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Move field ${index + 1} up`} disabled={index === 0} onClick={() => move(index, index - 1)}><ArrowUp aria-hidden="true" /></Button>
              <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Move field ${index + 1} down`} disabled={index === value.length - 1} onClick={() => move(index, index + 1)}><ArrowDown aria-hidden="true" /></Button>
              <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Remove field ${index + 1}`} onClick={() => remove(index)}><Trash2 aria-hidden="true" /></Button>
            </div>
          </fieldset>
        );
      })}
      <Button type="button" variant="outline" className="h-11 md:h-9" disabled={value.length >= maxFields} onClick={() => onChange([...value, { key: "", label: "", type: "short" }])}>
        <Plus aria-hidden="true" /> Add field
      </Button>
    </div>
  );
}
