// src/features/promise-land/actions.ts
/**
 * Server Actions for Promise Land. The owner always comes from validateIdentity(), never
 * from the client. Each mutation is a read-modify-write on the user's own document and
 * returns the full list, so the browser can replace its copy.
 */
"use server";

import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { applyPromiseEdit, createPromise, normalizePromises, PROMISE_NAMESPACE, toggleComplete } from "./lib/promises";
import type { PromiseDocument, PromiseItem } from "./types";

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

const addSchema = z.object({
  text: z.string().trim().min(1, "Write what you are aiming for.").max(300, "Keep it under 300 characters."),
  description: z.string().trim().max(1000, "Keep the description under 1000 characters.").optional(),
  kind: z.enum(["goal", "promise"]),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
});

const idSchema = z.string().min(1).max(64);

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Request failed.";
}

export async function listPromises(): Promise<ActionResult<PromiseItem[]>> {
  try {
    const identity = await validateIdentity();
    const stored = await readUserData<{ items?: unknown }>(identity.username, PROMISE_NAMESPACE, { items: [] });
    return { ok: true, data: normalizePromises(stored.items) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function addPromise(input: z.input<typeof addSchema>): Promise<ActionResult<PromiseItem[]>> {
  try {
    const parsed = addSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
    const identity = await validateIdentity();
    const item = createPromise(parsed.data);
    const doc = await updateUserData<PromiseDocument>(identity.username, PROMISE_NAMESPACE, { items: [] }, (current) => ({
      items: [item, ...normalizePromises(current.items)],
    }));
    return { ok: true, data: doc.items };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function updatePromise(
  id: string,
  input: z.input<typeof addSchema>,
): Promise<ActionResult<PromiseItem[]>> {
  try {
    const safeId = idSchema.parse(id);
    const parsed = addSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
    const identity = await validateIdentity();
    const doc = await updateUserData<PromiseDocument>(identity.username, PROMISE_NAMESPACE, { items: [] }, (current) => {
      const items = normalizePromises(current.items);
      if (!items.some((item) => item.id === safeId)) {
        // Throwing here stops updateUserData before it writes anything.
        throw new Error("That item no longer exists. Refresh the page.");
      }
      return {
        items: items.map((item) => (item.id === safeId ? applyPromiseEdit(item, parsed.data) : item)),
      };
    });
    return { ok: true, data: doc.items };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function togglePromise(id: string): Promise<ActionResult<PromiseItem[]>> {
  try {
    const safeId = idSchema.parse(id);
    const identity = await validateIdentity();
    const doc = await updateUserData<PromiseDocument>(identity.username, PROMISE_NAMESPACE, { items: [] }, (current) => {
      const items = normalizePromises(current.items);
      return {
        items: items.map((item) => (item.id === safeId ? toggleComplete(item) : item)),
      };
    });
    return { ok: true, data: doc.items };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function deletePromise(id: string): Promise<ActionResult<PromiseItem[]>> {
  try {
    const safeId = idSchema.parse(id);
    const identity = await validateIdentity();
    const doc = await updateUserData<PromiseDocument>(identity.username, PROMISE_NAMESPACE, { items: [] }, (current) => ({
      items: normalizePromises(current.items).filter((item) => item.id !== safeId),
    }));
    return { ok: true, data: doc.items };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
