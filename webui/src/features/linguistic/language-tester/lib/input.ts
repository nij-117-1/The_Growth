// src/features/linguistic/language-tester/lib/input.ts
/**
 * Input helpers for the Language Tester actions: zod validation of action input and
 * chat-history trimming. Pure functions, no network access.
 */
import type { z } from "zod";
import type { ChatMessage } from "../types";

/** Validates an action input with zod. Throws the given message when it fails. */
export function parseOrThrow<S extends z.ZodType>(schema: S, value: unknown, message: string): z.output<S> {
  const result = schema.safeParse(value);
  if (!result.success) throw new Error(message);
  return result.data as z.output<S>;
}

/**
 * The UI sends the history with the latest user message already on the end. Drop that
 * message so the model does not read the same line twice.
 */
export function priorTurns(history: ChatMessage[], latest: string): ChatMessage[] {
  const last = history[history.length - 1];
  if (last && last.role.toLowerCase() === "user" && last.content.trim() === latest.trim()) {
    return history.slice(0, -1);
  }
  return history;
}

/** Renders the turns as "Role: text" lines. Returns undefined when there are none. */
export function transcriptText(turns: ChatMessage[]): string | undefined {
  if (turns.length === 0) return undefined;
  return turns.map((turn) => `${turn.role}: ${turn.content}`).join("\n");
}
