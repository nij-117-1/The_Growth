// src/features/linguistic/idioms/lib/saved.ts
/**
 * Saved-idioms list, kept in localStorage on this device. Saved idioms are
 * passed to the generator as "avoid" so the learner does not see them again.
 */
"use client";

import { useCallback, useMemo } from "react";
import { z } from "zod";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { IdiomLessonSchema, type IdiomLesson } from "../types";

const STORAGE_KEY = "linguistic.idioms.saved.v1";

const SavedIdiomSchema = z.object({
  id: z.string(),
  idiom: z.string(),
  meaning: z.string(),
  targetLanguage: z.string(),
  savedAt: z.string(),
  /** The full lesson, so it can be reopened. Missing on entries saved by earlier versions. */
  lesson: IdiomLessonSchema.optional().catch(undefined),
});
export type SavedIdiom = z.infer<typeof SavedIdiomSchema>;

const EMPTY: SavedIdiom[] = [];

function idiomId(idiom: string, targetLanguage: string): string {
  return `${targetLanguage.trim().toLowerCase()}::${idiom.trim().toLowerCase()}`;
}

export function useSavedIdioms() {
  const { value, setValue } = usePersistedState<SavedIdiom[]>({
    key: STORAGE_KEY,
    initialValue: EMPTY,
    debounceMs: 0,
  });

  // Drop anything malformed in storage rather than trusting it.
  const items = useMemo(
    () =>
      Array.isArray(value)
        ? value.flatMap((item) => {
            const parsed = SavedIdiomSchema.safeParse(item);
            return parsed.success ? [parsed.data] : [];
          })
        : EMPTY,
    [value]
  );

  const isSaved = useCallback(
    (idiom: string, targetLanguage: string) =>
      items.some((item) => item.id === idiomId(idiom, targetLanguage)),
    [items]
  );

  const save = useCallback(
    (lesson: IdiomLesson, targetLanguage: string) => {
      const idiom = lesson.idiom_in_target_language;
      const id = idiomId(idiom, targetLanguage);
      setValue((prev) => {
        const current = Array.isArray(prev) ? prev : EMPTY;
        if (current.some((item) => item.id === id)) return current;
        return [
          {
            id,
            idiom: idiom.trim(),
            meaning: lesson.figurative_meaning.trim(),
            targetLanguage,
            savedAt: new Date().toISOString(),
            lesson,
          },
          ...current,
        ];
      });
    },
    [setValue]
  );

  const remove = useCallback(
    (id: string) => setValue((prev) => (Array.isArray(prev) ? prev : EMPTY).filter((item) => item.id !== id)),
    [setValue]
  );

  /** Puts back an item removed by mistake (used by the Undo action). */
  const restore = useCallback(
    (item: SavedIdiom) =>
      setValue((prev) => {
        const current = Array.isArray(prev) ? prev : EMPTY;
        if (current.some((existing) => existing.id === item.id)) return current;
        return [item, ...current];
      }),
    [setValue]
  );

  return { items, isSaved, save, remove, restore };
}
