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
  const resultRef = useRef<TResult | null>(null);
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistNow = useCallback(
    (values: TForm, resultValue: TResult | null) => {
      if (persistTimer.current) clearTimeout(persistTimer.current);
      persistTimer.current = setTimeout(() => {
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
      }, 300);
    },
    [storageKey, storage]
  );

  // 1. Hydrate the form + result from localStorage after mount.
  useEffect(() => {
    try {
      const raw = storage.getItem(storageKey);
      if (raw) {
        const draftSchema = z.object({
          form: schema,
          result: z.unknown().nullable(),
          savedAt: z.string().optional(),
        });
        const parsed = draftSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          form.reset(parsed.data.form);
          resultRef.current = (parsed.data.result as TResult | null) ?? null;
          setResultState(resultRef.current);
        }
      }
    } catch (error) {
      console.error(`[usePersistedForm] Failed to hydrate "${storageKey}":`, error);
    } finally {
      hydrated.current = true;
    }
  }, [storageKey, schema, form, storage]);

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
