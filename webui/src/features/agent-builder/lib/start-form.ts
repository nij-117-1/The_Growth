/**
 * A start form: what an agent asks for before a new chat begins. The answers are sent as
 * the first message; a field marked `keep` is saved as a chat setting instead, so it goes
 * with every message and can be changed later. Pure and client-safe.
 */
import type { ChatSettingField } from "../prebuilt/types";

export const FORM_FIELD_TYPES = [
  { value: "short", label: "Short text" },
  { value: "long", label: "Long text" },
  { value: "select", label: "Dropdown" },
  { value: "number", label: "Number" },
] as const;

export type FormFieldType = (typeof FORM_FIELD_TYPES)[number]["value"];

export interface FormField {
  /** Stable once saved: chat settings are stored under it. */
  key: string;
  label: string;
  type: FormFieldType;
  required?: boolean;
  placeholder?: string;
  /** Choices of a dropdown. */
  options?: string[];
  /** A dropdown also lets the user type their own value. */
  allowCustom?: boolean;
  defaultValue?: string;
  /** Folded under "More options". */
  more?: boolean;
  /** Sent with every message of the chat, not only the first. */
  keep?: boolean;
}

export const FORM_LIMITS = { fields: 10, labelChars: 80, placeholderChars: 160, options: 20, optionChars: 60, shortChars: 200, longChars: 8000 } as const;

export const maxValueChars = (field: FormField) => (field.type === "long" ? FORM_LIMITS.longChars : FORM_LIMITS.shortChars);

/** A key from the label that no other field uses. */
export function fieldKey(label: string, taken: readonly string[]): string {
  const base = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "field";
  let key = base;
  for (let n = 2; taken.includes(key); n += 1) key = `${base}_${n}`;
  return key;
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** Stored or submitted data as a safe form. Fields without a label are dropped. */
export function cleanStartForm(raw: unknown): FormField[] {
  if (!Array.isArray(raw)) return [];
  const keys: string[] = [];
  return raw.slice(0, FORM_LIMITS.fields).flatMap((item): FormField[] => {
    if (!item || typeof item !== "object") return [];
    const input = item as Record<string, unknown>;
    const label = text(input.label, FORM_LIMITS.labelChars);
    if (!label) return [];
    const type = FORM_FIELD_TYPES.find((option) => option.value === input.type)?.value ?? "short";
    const saved = text(input.key, 60);
    const key = /^[a-z0-9_]+$/.test(saved) && !keys.includes(saved) ? saved : fieldKey(label, keys);
    keys.push(key);
    const options = Array.isArray(input.options)
      ? [...new Set(input.options.map((option) => text(option, FORM_LIMITS.optionChars)).filter(Boolean))].slice(0, FORM_LIMITS.options)
      : [];
    const placeholder = text(input.placeholder, FORM_LIMITS.placeholderChars);
    const defaultValue = text(input.defaultValue, type === "long" ? FORM_LIMITS.longChars : FORM_LIMITS.shortChars);
    return [
      {
        key,
        label,
        type,
        ...(input.required === true && { required: true }),
        ...(placeholder && { placeholder }),
        ...(type === "select" && { options }),
        ...(type === "select" && input.allowCustom === true && { allowCustom: true }),
        ...(defaultValue && { defaultValue }),
        ...(input.more === true && input.required !== true && { more: true }),
        ...(input.keep === true && { keep: true }),
      },
    ];
  });
}

/** What stops a form being saved, or null. */
export function startFormProblem(raw: unknown): string | null {
  if (raw === undefined) return null;
  if (!Array.isArray(raw)) return "The start form is not readable.";
  if (raw.length > FORM_LIMITS.fields) return `A start form can have up to ${FORM_LIMITS.fields} fields.`;
  const fields = cleanStartForm(raw);
  if (fields.length !== raw.length) return "Give every start form field a label.";
  const short = fields.find((field) => field.type === "select" && (field.options?.length ?? 0) < 2);
  if (short) return `Give "${short.label}" at least two choices.`;
  if (new Set(fields.map((field) => field.label.toLowerCase())).size !== fields.length) return "Start form labels must be different.";
  return null;
}

/** The `keep` fields, in the shape of chat settings. */
export function keptFields(form: readonly FormField[] | undefined): ChatSettingField[] {
  return (form ?? [])
    .filter((field) => field.keep)
    .map((field) => ({ key: field.key, label: field.label, placeholder: field.placeholder, maxLength: maxValueChars(field), multiline: field.type === "long" }));
}

/** An agent's own chat settings plus the form fields it keeps, or undefined when it has none. */
export function chatFields(settings: ChatSettingField[] | undefined, form: readonly FormField[] | undefined): ChatSettingField[] | undefined {
  const fields = [...(settings ?? []), ...keptFields(form)];
  return fields.length ? fields : undefined;
}

export function initialValues(form: readonly FormField[], last: Record<string, unknown> = {}): Record<string, string> {
  return Object.fromEntries(
    form.map((field) => {
      const before = typeof last[field.key] === "string" ? (last[field.key] as string) : null;
      // A choice the owner has since removed is not brought back.
      const usable = before !== null && (field.type !== "select" || field.allowCustom || field.options?.includes(before));
      return [field.key, usable ? before : (field.defaultValue ?? "")];
    }),
  );
}

export const missingFields = (form: readonly FormField[], values: Record<string, string>) =>
  form.filter((field) => field.required && !values[field.key]?.trim());

/** The first message, and the values to save as chat settings. */
export function formSubmission(form: readonly FormField[], values: Record<string, string>): { message: string; settings: Record<string, string> } {
  const settings: Record<string, string> = {};
  const parts: string[] = [];
  for (const field of form) {
    const value = values[field.key]?.trim().slice(0, maxValueChars(field));
    if (!value) continue;
    if (field.keep) settings[field.key] = value;
    else {
      const label = /[?:.]$/.test(field.label) ? field.label : `${field.label}:`;
      parts.push(`${label}${field.type === "long" ? "\n" : " "}${value}`);
    }
  }
  return { message: parts.join("\n\n") || "Please start.", settings };
}
