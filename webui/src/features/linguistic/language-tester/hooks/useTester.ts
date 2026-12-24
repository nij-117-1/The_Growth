/**
 * State shared by the three testers: the saved form, the generate request, and the saved result
 * with the learner's progress, so a refresh keeps the answers.
 */
"use client";

import { useMemo } from "react";
import type { FieldValues } from "react-hook-form";
import type { z } from "zod";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import type { ActionResult } from "../types";

interface Options<TForm extends FieldValues, TResult> {
  schema: z.ZodType<TForm>;
  resultSchema: z.ZodType<TResult>;
  storageKey: string;
  defaults: TForm;
  action: (input: TForm) => Promise<ActionResult<TResult>>;
}

/** Identifies one generated set. Results saved before ids existed are identified by their content. */
function resultKey(result: object): string {
  if ("id" in result && typeof result.id === "string") return result.id;
  return JSON.stringify({ ...result, progress: undefined });
}

export function useTester<TForm extends FieldValues, TResult extends object>({
  schema,
  resultSchema,
  storageKey,
  defaults,
  action,
}: Options<TForm, TResult>) {
  const persisted = usePersistedForm<TForm, TResult>({ schema, storageKey, defaults });
  const tool = useToolRequest<TForm, TResult>({
    run: async (input) => {
      const response = await action(input);
      if (!response.ok) throw new Error(response.error);
      return response.data;
    },
    onSuccess: persisted.setResult,
  });
  const pair = useToolLanguagePair();

  const result = useMemo(() => {
    const parsed = resultSchema.safeParse(persisted.result);
    return parsed.success ? parsed.data : null;
  }, [persisted.result, resultSchema]);
  const key = result ? resultKey(result) : "";

  /** Changes the result on screen. Does nothing if a newer set has replaced it in the meantime. */
  const update = (change: (current: TResult) => TResult) => {
    persisted.setResult((previous) => {
      const parsed = resultSchema.safeParse(previous);
      return parsed.success && resultKey(parsed.data) === key ? change(parsed.data) : previous;
    });
  };

  const submit = persisted.form.handleSubmit(tool.execute);

  return {
    persisted,
    tool,
    pair,
    result,
    key,
    update,
    submit,
    /** Sets some fields and runs, for the examples in the empty state. */
    runWith: (values: Partial<TForm>) => {
      for (const [name, value] of Object.entries(values)) {
        persisted.form.setValue(name as never, value as never, { shouldDirty: true });
      }
      void submit();
    },
    reset: () => {
      tool.reset();
      persisted.resetDraft();
    },
    clear: () => {
      tool.reset();
      persisted.clearDraft();
    },
  };
}
