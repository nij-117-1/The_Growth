// src/features/agent-builder/lib/tutor-sessions.ts
/**
 * Reads the files the old Tutor Chat saved (DATA_DIR/tutor/<id>.json), in both of
 * the shapes it wrote. Pure.
 */
import type { KeyConcept } from "./chat-extras";

export interface TutorSession {
  id: string;
  owner: string;
  title: string;
  topic: string;
  background: string;
  messages: { role: "user" | "assistant"; text: string; concepts: KeyConcept[] }[];
  createdAt: string;
  updatedAt: string;
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

function concepts(value: unknown): KeyConcept[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const { title, description } = (item ?? {}) as Record<string, unknown>;
    return typeof title === "string" && typeof description === "string" ? [{ title, description }] : [];
  });
}

/** The session, or null when the file is not one. */
export function readTutorSession(raw: unknown): TutorSession | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const id = text(data.id);
  const owner = text(data.owner);
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id) || !owner || !Array.isArray(data.chat_history)) return null;

  // Concepts are listed per reply in `breakdowns`; the oldest files kept them on the message.
  const perReply = Array.isArray(data.breakdowns) ? data.breakdowns : [];
  let replies = 0;
  const messages = data.chat_history.flatMap((item): TutorSession["messages"] => {
    const { role, content, breakdown } = (item ?? {}) as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return [];
    const found = role === "assistant" ? concepts(perReply[replies++] ?? breakdown) : [];
    return [{ role, text: content, concepts: found }];
  });

  const created = Date.parse(text(data.createdAt)) || 0;
  const updated = Math.max(Date.parse(text(data.updatedAt)) || 0, created);
  const topic = text(data.master_topic);
  return {
    id,
    owner,
    title: text(data.title) || topic || "Tutor chat",
    topic,
    background: text(data.additional_context),
    messages,
    createdAt: new Date(created).toISOString(),
    updatedAt: new Date(updated).toISOString(),
  };
}

/** The chat thread a session becomes. Fixed, so importing twice can't make two. */
export function tutorThreadId(sessionId: string): string {
  return `tutor-${sessionId}`;
}
