/**
 * Keeps generated foundation content, so the same place or lesson stays the same from one day to
 * the next. Stored per user. Server-only.
 */
import "server-only";
import type { z } from "zod";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";

const ENTRIES_MAX = 100;
type Store = Record<string, unknown>;

/** `namespace` is a file name such as "linguistic-situations". `fresh` replaces the saved copy. */
export async function cachedContent<S extends z.ZodType>(
  namespace: string,
  keyParts: readonly string[],
  schema: S,
  generate: () => Promise<z.output<S>>,
  fresh = false,
): Promise<z.output<S>> {
  const { username } = await getCurrentIdentity();
  const key = JSON.stringify(keyParts.map((part) => part.trim().toLowerCase()));
  if (!fresh) {
    const saved = schema.safeParse((await readUserData<Store>(username, namespace, {}))[key]);
    if (saved.success) return saved.data;
  }
  const value = await generate();
  await updateUserData<Store>(username, namespace, {}, (current) => {
    const entries = Object.entries(current).filter(([name]) => name !== key);
    return Object.fromEntries([...entries.slice(-(ENTRIES_MAX - 1)), [key, value]]);
  });
  return value;
}
