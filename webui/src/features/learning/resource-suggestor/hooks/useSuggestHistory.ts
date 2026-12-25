// src/features/learning/resource-suggestor/hooks/useSuggestHistory.ts
/**
 * Last 10 Resource Suggestor runs, kept in this browser's localStorage only
 * (nothing is sent to the server). Uses useSyncExternalStore so the server
 * render and first client render both show an empty list, with no hydration mismatch.
 */
"use client";

import { useCallback, useSyncExternalStore } from "react";
import { z } from "zod";
import { useSubjectStorageKey } from "@/features/master-subject/components/subject-scope-provider";
import type { RefinementId, ResourceSuggestorFormValues, ResourceSuggestorResponse } from "../types";
import { RefinementIdSchema, ResourceSuggestorResponseSchema, SearchModeSchema } from "../types";

export const HISTORY_KEY = "learning.resource-suggestor.history.v1";
export const HISTORY_LIMIT = 10;

export interface SuggestHistoryEntry {
  id: string;
  savedAt: string;
  form: ResourceSuggestorFormValues;
  refinement?: RefinementId;
  result: ResourceSuggestorResponse;
}

const EntrySchema = z.object({
  id: z.string(),
  savedAt: z.string(),
  form: z.object({
    background_subject: z.string(),
    target_topic: z.string(),
    preferred_format: z.string().default("any"),
    additional_preferences: z.string().default(""),
    search_mode: SearchModeSchema.default("web"),
  }),
  refinement: RefinementIdSchema.optional(),
  result: ResourceSuggestorResponseSchema,
});

const EMPTY: SuggestHistoryEntry[] = [];

/** Drops entries that no longer match the schema, so one bad entry never hides the rest. */
function parseEntries(raw: string | null): SuggestHistoryEntry[] {
  if (!raw) return EMPTY;
  try {
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return EMPTY;
    const out: SuggestHistoryEntry[] = [];
    for (const item of list) {
      const parsed = EntrySchema.safeParse(item);
      if (parsed.success) out.push(parsed.data as SuggestHistoryEntry);
    }
    return out.slice(0, HISTORY_LIMIT);
  } catch {
    return EMPTY;
  }
}

// Cache by raw string so getSnapshot returns the same array until storage changes.
let cachedRaw: string | null | undefined;
let cachedEntries: SuggestHistoryEntry[] = EMPTY;
const listeners = new Set<() => void>();

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function getSnapshot(key: string): SuggestHistoryEntry[] {
  const raw = readRaw(key);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedEntries = parseEntries(raw);
  }
  return cachedEntries;
}

function getServerSnapshot(): SuggestHistoryEntry[] {
  return EMPTY;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function write(key: string, entries: SuggestHistoryEntry[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(entries.slice(0, HISTORY_LIMIT)));
  } catch (error) {
    console.error(`[useSuggestHistory] Failed to persist "${key}":`, error);
  }
  listeners.forEach((listener) => listener());
}

export function useSuggestHistory() {
  const key = useSubjectStorageKey()(HISTORY_KEY);
  const entries = useSyncExternalStore(subscribe, () => getSnapshot(key), getServerSnapshot);

  /** Adds a run to the front of the list, dropping the oldest beyond the limit. */
  const add = useCallback((entry: SuggestHistoryEntry) => {
    write(key, [entry, ...getSnapshot(key).filter((e) => e.id !== entry.id)]);
  }, [key]);

  /** Replaces the stored result for one run (used when a resource is saved or marked done). */
  const updateResult = useCallback((id: string, result: ResourceSuggestorResponse) => {
    write(key, getSnapshot(key).map((e) => (e.id === id ? { ...e, result } : e)));
  }, [key]);

  const clear = useCallback(() => {
    write(key, []);
  }, [key]);

  return { entries, add, updateResult, clear };
}
