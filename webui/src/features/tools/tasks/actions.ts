// src/features/tools/tasks/actions.ts
/**
 * Server Actions that load and save the signed-in user's task document.
 * Replaces the device-local storage the React Native app used. Storage is
 * per user: DATA_DIR/user-data/<username>/tasks.json.
 */
"use server";

import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeNamedItems } from "./lib/named-items";
import { normalizeTasks } from "./lib/tasks";
import type { Label, Project, TaskDocument } from "./types";

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

const NAMESPACE = "tasks";

function normalizeDocument(value: unknown): TaskDocument {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    tasks: normalizeTasks(raw.tasks),
    projects: normalizeNamedItems<Project>(raw.projects),
    labels: normalizeNamedItems<Label>(raw.labels),
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Request failed.";
}

export async function loadTaskDocument(): Promise<ActionResult<TaskDocument>> {
  try {
    const identity = await getCurrentIdentity();
    const stored = await readUserData<unknown>(identity.username, NAMESPACE, {});
    return { ok: true, data: normalizeDocument(stored) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function saveTaskDocument(input: TaskDocument): Promise<ActionResult> {
  try {
    const identity = await getCurrentIdentity();
    await writeUserData(identity.username, NAMESPACE, normalizeDocument(input));
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
