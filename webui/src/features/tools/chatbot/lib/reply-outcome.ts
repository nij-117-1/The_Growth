// src/features/tools/chatbot/lib/reply-outcome.ts
/** Decides how a finished reply is saved: done, or failed with a message. Pure functions only. */
import type { ChatMessage } from "../types";

export function replyOutcome(reply: string, failure: string | null): Pick<ChatMessage, "status" | "content" | "error"> {
  if (failure) return { status: "error", content: "", error: failure };
  if (reply.trim()) return { status: "done", content: reply, error: null };
  return { status: "error", content: "", error: "The model returned an empty reply." };
}
