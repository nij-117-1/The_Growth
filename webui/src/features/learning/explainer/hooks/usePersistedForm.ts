// src/features/learning/explainer/hooks/usePersistedForm.ts
/**
 * The "better implementation" for prefilled, refresh-safe forms.
 *
 * Combines react-hook-form with localStorage persistence:
 *  - Ships curated DEFAULT values (prefill) and restores the last draft on mount
 *    (hydration-safe: restore happens after mount, so no SSR mismatch).
 *  - The persisted draft is validated with the form's Zod schema before being
 *    applied, so corrupt/partial drafts fall back to defaults.
 *  - Form inputs are debounced-written on every keystroke.
 *  - The last RESULT is stored in the same key (once per generation) so a
 *    refresh restores both your inputs and the previous output.
 *  - Exposes resetDraft() (back to defaults) and clearDraft() (wipe storage).
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Resolver,
  type UseFormReturn,
} from "react-hook-form";
import { zodResolver } from "@/lib/zod-resolver";
import { z } from "zod";
import type { PersistStatus } from "./usePersistedState";
import { useSessionScope } from "@/features/sessions/components/tool-sessions";

interface UsePersistedFormOptions<TForm extends FieldValues> {
  /** Zod schema used for validation AND draft hydration. */
  schema: z.ZodType<TForm>;
  /** Versioned localStorage key, e.g. "learning.explainer.explain.v1". */
  storageKey: string;
  /** Curated default form values used as prefill / fallback. */
  defaults: TForm;
}

interface PersistedDraft<TForm, TResult> {
  form: TForm;
  result: TResult | null;
  savedAt?: string;
}

export interface UsePersistedFormResult<TForm extends FieldValues, TResult> {
  /** react-hook-form instance (pass to <form {...form}> or fields). */
  form: UseFormReturn<TForm>;
  /** "idle" before hydration, "saving"/"saved" while persisting. */
  status: PersistStatus;
  /** Last generated result, restored from localStorage. */
  result: TResult | null;
  /**
   * Persist a freshly generated result immediately. Pass a function to build the
   * next result from the latest saved one (safe when several updates overlap).
   */
  setResult: (result: TResult | null | ((previous: TResult | null) => TResult | null)) => void;
  /** Reset form + result to the curated defaults. */
  resetDraft: () => void;
  /** Wipe localStorage and reset to defaults. */
  clearDraft: () => void;
}

/**
 * A half-filled draft fails the request schema (a required field is still empty). Keep the fields
 * that are usable, so a refresh never loses typed text; the rest fall back to the defaults.
 */
function restorePartial<TForm extends FieldValues>(
  schema: z.ZodType<TForm>,
  defaults: TForm,
  draft: unknown
): TForm | null {
  if (!draft || typeof draft !== "object" || !("form" in draft)) return null;
  const stored = draft.form;
  if (!stored || typeof stored !== "object") return null;
  const check = schema.safeParse(stored);
  // Length problems are normal while typing. Any other issue (bad type or option) drops the field.
  const bad = new Set(
    check.success
      ? []
      : check.error.issues
          .filter((issue) => issue.code !== "too_small" && issue.code !== "too_big")
          .map((issue) => String(issue.path[0]))
  );
  const values: Record<string, unknown> = { ...defaults };
  for (const [key, value] of Object.entries(stored)) {
    if (key in values && !bad.has(key) && typeof value === typeof values[key]) values[key] = value;
  }
  return values as TForm;
}

export function usePersistedForm<TForm extends FieldValues, TResult>({
  schema,
  storageKey: baseStorageKey,
  defaults,
}: UsePersistedFormOptions<TForm>): UsePersistedFormResult<TForm, TResult> {
  // Inside a ToolSessions scope this is the active server session; elsewhere localStorage.
  const { storage } = useSessionScope();
  const storageKey = baseStorageKey;

  // Cast is contained: TForm is always `z.infer<typeof schema>` at call sites,
  // and the concrete schema is validated/hydrated separately below.
  const resolver = zodResolver(schema) as unknown as Resolver<TForm>;
  const form = useForm<TForm, unknown, TForm>({
    resolver,
    defaultValues: defaults as DefaultValues<TForm>,
  });

  const [status, setStatus] = useState<PersistStatus>("idle");
  const [result, setResultState] = useState<TResult | null>(null);

  const hydrated = useRef(false);
  // Read once at hydration; some callers build a new defaults object on every render.
  const defaultsRef = useRef(defaults);
  const resultRef = useRef<TResult | null>(null);
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The debounced write still waiting to run, so leaving the page can run it instead of losing it.
  const pendingWrite = useRef<(() => void) | null>(null);

  const persistNow = useCallback(
    (values: TForm, resultValue: TResult | null) => {
      if (persistTimer.current) clearTimeout(persistTimer.current);
      const write = () => {
        pendingWrite.current = null;
        try {
          const draft: PersistedDraft<TForm, TResult> = {
            form: values,
            result: resultValue,
            savedAt: new Date().toISOString(),
          };
          storage.setItem(storageKey, JSON.stringify(draft));
          setStatus("saved");
        } catch (error) {
          console.error(`[usePersistedForm] Failed to persist "${storageKey}":`, error);
          setStatus("saved");
        }
      };
      pendingWrite.current = write;
      persistTimer.current = setTimeout(write, 300);
    },
    [storageKey, storage]
  );

  // 1. Hydrate the form + result from localStorage after mount.
  useEffect(() => {
    // Text typed before the draft loads is newer than the draft, so it wins over the stored values.
    // Only fields that differ from the curated defaults count as typed.
    const current = form.getValues() as Record<string, unknown>;
    const defaultValues = defaultsRef.current as Record<string, unknown>;
    const typed: Record<string, unknown> = {};
    for (const key of Object.keys(current)) {
      if (key in defaultValues && current[key] !== defaultValues[key]) typed[key] = current[key];
    }
    const hasTyped = Object.keys(typed).length > 0;
    try {
      const raw = storage.getItem(storageKey);
      if (raw) {
        const draftSchema = z.object({
          form: schema,
          result: z.unknown().nullable(),
          savedAt: z.string().optional(),
        });
        const stored: unknown = JSON.parse(raw);
        const parsed = draftSchema.safeParse(stored);
        if (parsed.success) {
          const values = hasTyped ? { ...parsed.data.form, ...typed } : parsed.data.form;
          form.reset(values as TForm);
          resultRef.current = (parsed.data.result as TResult | null) ?? null;
          setResultState(resultRef.current);
          // This effect also re-runs when the store changes. Then the values restored above look
          // "typed", so only save when they really differ from what is stored. Otherwise every mount
          // writes, and inside ToolSessions that write can keep remounting the page.
          if (hasTyped && JSON.stringify(values) !== JSON.stringify(parsed.data.form)) {
            persistNow(values as TForm, resultRef.current);
          }
        } else {
          const partial = restorePartial(schema, defaultsRef.current, stored);
          const base = partial ?? (hasTyped ? (defaultsRef.current as TForm) : null);
          const values = base ? ({ ...base, ...typed } as TForm) : null;
          // keepDefaultValues: "Reset to defaults" must still mean the curated defaults.
          if (values) form.reset(values, { keepDefaultValues: true });
          // A half-filled form does not make the last result wrong, so keep it.
          if (partial && stored && typeof stored === "object" && "result" in stored) {
            resultRef.current = (stored.result as TResult | null) ?? null;
            setResultState(resultRef.current);
          }
          const storedForm = stored && typeof stored === "object" ? (stored as { form?: unknown }).form : undefined;
          if (values && hasTyped && JSON.stringify(values) !== JSON.stringify(storedForm)) persistNow(values, resultRef.current);
        }
      } else if (hasTyped) {
        // No draft yet: keep the typed text and save it.
        persistNow(current as TForm, resultRef.current);
      }
    } catch (error) {
      console.error(`[usePersistedForm] Failed to hydrate "${storageKey}":`, error);
    } finally {
      hydrated.current = true;
    }
  }, [storageKey, schema, form, storage, persistNow]);

  // 2. Persist form values on every change (debounced), once hydrated.
  // Known lint warning (react-hooks/incompatible-library) on form.watch below: React Hook Form's
  // watch() cannot be memoized, so the React Compiler skips this hook. The subscription is
  // correct as written (it is re-created only when form or persistNow change), so the warning is
  // accepted. It does not mean a bug. Not suppressed with eslint-disable on purpose.
  useEffect(() => {
    const subscription = form.watch((values) => {
      if (!hydrated.current) return;
      setStatus("saving");
      persistNow(values as TForm, resultRef.current);
    });
    return () => {
      subscription.unsubscribe();
      if (persistTimer.current) clearTimeout(persistTimer.current);
      pendingWrite.current?.();
    };
  }, [form, persistNow]);

  const setResult = useCallback(
    (next: TResult | null | ((previous: TResult | null) => TResult | null)) => {
      const value =
        typeof next === "function"
          ? (next as (previous: TResult | null) => TResult | null)(resultRef.current)
          : (next as TResult | null);
      resultRef.current = value;
      setResultState(value);
      persistNow(form.getValues(), value);
    },
    [form, persistNow]
  );

  const resetDraft = useCallback(() => {
    form.reset(defaults);
    resultRef.current = null;
    setResultState(null);
    persistNow(defaults, null);
  }, [form, defaults, persistNow]);

  const clearDraft = useCallback(() => {
    if (persistTimer.current) clearTimeout(persistTimer.current);
    pendingWrite.current = null;
    try {
      storage.removeItem(storageKey);
    } catch {
      // ignore storage errors
    }
    form.reset(defaults);
    resultRef.current = null;
    setResultState(null);
  }, [storageKey, form, defaults, storage]);

  return { form, status, result, setResult, resetDraft, clearDraft };
}
