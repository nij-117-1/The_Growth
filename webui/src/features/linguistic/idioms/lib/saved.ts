/**
 * Saved idioms. They are part of My Words, so they follow the learner to every device and come
 * back in review. Saved idioms are passed to the generator as "avoid".
 * Idioms saved by earlier versions in this browser are moved over once.
 */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { addWordsAction, listWordsAction, removeWordAction, restoreWordAction } from "@/features/linguistic/words/actions/words";
import { wordKey } from "@/features/linguistic/words/lib/words";
import type { NewWord, SavedWord, WordResult } from "@/features/linguistic/words/types";
import { IdiomLessonSchema, type IdiomLesson } from "../types";

const LEGACY_KEY = "linguistic.idioms.saved.v1";

const LegacySchema = z.object({
  idiom: z.string(),
  meaning: z.string(),
  targetLanguage: z.string(),
  lesson: IdiomLessonSchema.optional().catch(undefined),
});

export interface SavedIdiom {
  id: string;
  idiom: string;
  meaning: string;
  targetLanguage: string;
  lesson?: IdiomLesson;
  word: SavedWord;
}

function toWord(idiom: string, meaning: string, language: string, lesson?: IdiomLesson): NewWord {
  return { language, text: idiom.trim(), meaning: meaning.trim().slice(0, 1000) || idiom, lesson, source: "idiom" };
}

function readLegacy(): NewWord[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(LEGACY_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((item) => {
      const parsed = LegacySchema.safeParse(item);
      if (!parsed.success) return [];
      const { idiom, meaning, targetLanguage, lesson } = parsed.data;
      return [toWord(idiom, meaning, targetLanguage, lesson)];
    });
  } catch {
    return [];
  }
}

export function useSavedIdioms() {
  const [words, setWords] = useState<SavedWord[]>([]);

  const apply = useCallback(async (request: Promise<WordResult<SavedWord[]>>) => {
    try {
      const result = await request;
      if (result.ok) setWords(result.data);
      else toast.error(result.error);
      return result.ok;
    } catch {
      toast.error("Could not reach the server. Try again.");
      return false;
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const legacy = readLegacy();
      const result = await (legacy.length > 0 ? addWordsAction(legacy) : listWordsAction()).catch(() => null);
      if (!result?.ok) return;
      // The old copy is removed only once the server has it.
      if (legacy.length > 0) window.localStorage.removeItem(LEGACY_KEY);
      if (active) setWords(result.data);
    })();
    return () => {
      active = false;
    };
  }, []);

  const items = useMemo<SavedIdiom[]>(
    () =>
      words
        .filter((word) => word.source === "idiom")
        .map((word) => ({
          id: word.id,
          idiom: word.text,
          meaning: word.meaning,
          targetLanguage: word.language,
          lesson: word.lesson,
          word,
        })),
    [words],
  );

  const isSaved = useCallback(
    (idiom: string, language: string) => {
      const key = wordKey(language, idiom);
      return words.some((word) => wordKey(word.language, word.text) === key);
    },
    [words],
  );

  const save = useCallback(
    (lesson: IdiomLesson, language: string) =>
      void apply(addWordsAction([toWord(lesson.idiom_in_target_language, lesson.figurative_meaning, language, lesson)])),
    [apply],
  );

  const remove = useCallback((id: string) => void apply(removeWordAction(id)), [apply]);
  /** Puts back an item removed by mistake (used by the Undo action). */
  const restore = useCallback((item: SavedIdiom) => void apply(restoreWordAction(item.word)), [apply]);

  return { items, isSaved, save, remove, restore };
}
