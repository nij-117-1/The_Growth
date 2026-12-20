// src/features/learning/tutor-chat/actions/sessions.ts
/**
 * Server Actions for tutor chat session CRUD + turn handling, backed by
 * per-user session files in DATA_DIR/tutor/. The owner is always derived from the
 * authenticated session, never trusted from the client.
 *
 * Every write re-reads the stored session under the file lock and applies only its
 * own change, so writes made by another tab are kept. A turn's model call runs
 * outside the lock (it can take longer than the lock timeout); its reply is then
 * appended to whatever the session holds when the write happens.
 *
 * Regenerate and edit-last replace the most recent exchange. They do so only if the
 * stored history is still the one the reply was made from. Otherwise they stop and
 * write nothing.
 */
"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import {
  CreateSessionInputSchema,
  RenameSessionInputSchema,
  TutorChatSessionSchema,
  UpdateSessionSettingsSchema,
  UserTurnInputSchema,
  type ChatMessage,
  type EducationalBreakdown,
  type TutorChatSession,
  type TutorChatSessionSummary,
} from "../types";
import {
  deleteSessionFile,
  getSession,
  listSessionFiles,
  saveSession,
  updateSession,
} from "../lib/db";
import { parseOrThrow } from "../lib/parse";
import { tutorChatAction } from "./chat";

const CHANGED_ELSEWHERE_MESSAGE =
  "This chat changed in another tab while the reply was being written. Reload it and try again. Nothing was replaced.";

function now(): string {
  return new Date().toISOString();
}

function toSummary(session: TutorChatSession): TutorChatSessionSummary {
  const messages = session.chat_history;
  const last = messages.length > 0 ? messages[messages.length - 1] : null;
  return {
    id: session.id,
    master_topic: session.master_topic,
    title: session.title,
    updatedAt: session.updatedAt,
    messageCount: messages.length,
    lastMessage: last?.content ?? "",
  };
}

/** The history a turn starts from, before its own user message is added. */
interface TurnBase {
  history: ChatMessage[];
  breakdowns: EducationalBreakdown[][];
}

/** True when the stored messages and breakdowns still match the snapshot. */
function hasSameExchanges(stored: TutorChatSession, snapshot: TutorChatSession): boolean {
  return (
    JSON.stringify(stored.chat_history) === JSON.stringify(snapshot.chat_history) &&
    JSON.stringify(stored.breakdowns) === JSON.stringify(snapshot.breakdowns)
  );
}

/**
 * Runs one tutor turn and persists it. The model is called first, without the lock.
 * The result is then applied to the session as stored at write time:
 * - append (send): the new user and assistant messages go after the stored messages.
 * - replace (regenerate, edit): the last exchange is swapped, but only if the stored
 *   history still matches the snapshot the reply was made from.
 */
async function completeTurn(
  owner: string,
  snapshot: TutorChatSession,
  base: TurnBase,
  userMessage: ChatMessage,
  replacesLastExchange: boolean
): Promise<TutorChatSession> {
  const historyWithUser: ChatMessage[] = [...base.history, userMessage];

  const response = await tutorChatAction({
    master_topic: snapshot.master_topic,
    additional_context: snapshot.additional_context || undefined,
    chat_history: historyWithUser,
    user_input: userMessage.content,
  });

  const assistantMessage: ChatMessage = {
    role: "assistant",
    content: response.tutor_response,
  };
  const breakdown = response.educational_breakdown;

  const saved = await updateSession(snapshot.id, owner, (current) => {
    if (replacesLastExchange) {
      if (!hasSameExchanges(current, snapshot)) throw new Error(CHANGED_ELSEWHERE_MESSAGE);
      return {
        ...current,
        chat_history: [...historyWithUser, assistantMessage],
        breakdowns: [...base.breakdowns, breakdown],
        updatedAt: now(),
      };
    }
    return {
      ...current,
      chat_history: [...current.chat_history, userMessage, assistantMessage],
      breakdowns: [...current.breakdowns, breakdown],
      updatedAt: now(),
    };
  });

  revalidatePath("/learning/tutor-chat");
  return saved;
}

/**
 * Splits the session at its last user message. Returns the history before that
 * question, the breakdowns for those earlier replies, and the question itself.
 */
function cutLastExchange(session: TutorChatSession): TurnBase & { lastUser: ChatMessage } {
  const messages = session.chat_history;
  let cut = -1;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "user") {
      cut = index;
      break;
    }
  }
  if (cut < 0) throw new Error("There is no question to replace yet.");

  const repliesBefore = messages.slice(0, cut).filter((m) => m.role === "assistant").length;
  return {
    history: messages.slice(0, cut),
    breakdowns: session.breakdowns.slice(0, repliesBefore),
    lastUser: messages[cut],
  };
}

export async function listSessionsAction(): Promise<TutorChatSessionSummary[]> {
  const identity = await validateIdentity();
  const sessions = await listSessionFiles(identity.username);
  return sessions.map(toSummary);
}

export async function getSessionAction(id: string): Promise<TutorChatSession | null> {
  const identity = await validateIdentity();
  return getSession(id, identity.username);
}

export async function createSessionAction(
  input: unknown
): Promise<TutorChatSession> {
  const identity = await validateIdentity();
  const payload = parseOrThrow(CreateSessionInputSchema, input, "Invalid session input");

  const timestamp = now();
  const session: TutorChatSession = {
    id: crypto.randomUUID(),
    owner: identity.username,
    master_topic: payload.master_topic,
    additional_context: payload.additional_context,
    chat_history: [],
    breakdowns: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const validated = parseOrThrow(TutorChatSessionSchema, session, "Invalid session document");
  await saveSession(validated);

  revalidatePath("/learning/tutor-chat");
  return validated;
}

export async function updateSessionSettingsAction(
  id: string,
  input: unknown
): Promise<TutorChatSession> {
  const identity = await validateIdentity();
  const payload = parseOrThrow(UpdateSessionSettingsSchema, input, "Invalid session settings");

  const updated = await updateSession(id, identity.username, (current) => ({
    ...current,
    master_topic: payload.master_topic,
    additional_context: payload.additional_context,
    updatedAt: now(),
  }));

  revalidatePath("/learning/tutor-chat");
  return updated;
}

/** Renames a session. An empty name removes the custom title. */
export async function renameSessionAction(
  id: string,
  input: unknown
): Promise<TutorChatSession> {
  const identity = await validateIdentity();
  const payload = parseOrThrow(RenameSessionInputSchema, input, "Invalid session name");

  const updated = await updateSession(id, identity.username, (current) => ({
    ...current,
    title: payload.title || undefined,
    updatedAt: now(),
  }));

  revalidatePath("/learning/tutor-chat");
  return updated;
}

/** Empties a session's messages and breakdowns. Settings and name are kept. */
export async function clearSessionAction(id: string): Promise<TutorChatSession> {
  const identity = await validateIdentity();

  const updated = await updateSession(id, identity.username, (current) => ({
    ...current,
    chat_history: [],
    breakdowns: [],
    updatedAt: now(),
  }));

  revalidatePath("/learning/tutor-chat");
  return updated;
}

export async function sendTurnAction(
  id: string,
  input: unknown
): Promise<TutorChatSession> {
  const identity = await validateIdentity();
  const session = await getSession(id, identity.username);
  if (!session) throw new Error("Session not found.");

  const payload = parseOrThrow(UserTurnInputSchema, input, "Invalid user input");

  return completeTurn(
    identity.username,
    session,
    { history: session.chat_history, breakdowns: session.breakdowns },
    { role: "user", content: payload.user_input },
    false
  );
}

/** Generates a new reply to the last question, replacing the previous reply. */
export async function regenerateLastReplyAction(id: string): Promise<TutorChatSession> {
  const identity = await validateIdentity();
  const session = await getSession(id, identity.username);
  if (!session) throw new Error("Session not found.");

  const { history, breakdowns, lastUser } = cutLastExchange(session);
  return completeTurn(identity.username, session, { history, breakdowns }, lastUser, true);
}

/** Replaces the last question with edited text and answers it again. */
export async function editLastQuestionAction(
  id: string,
  input: unknown
): Promise<TutorChatSession> {
  const identity = await validateIdentity();
  const session = await getSession(id, identity.username);
  if (!session) throw new Error("Session not found.");

  const payload = parseOrThrow(UserTurnInputSchema, input, "Invalid user input");
  const { history, breakdowns } = cutLastExchange(session);
  return completeTurn(
    identity.username,
    session,
    { history, breakdowns },
    { role: "user", content: payload.user_input, edited: true },
    true
  );
}

export async function deleteSessionAction(id: string): Promise<void> {
  const identity = await validateIdentity();
  await deleteSessionFile(id, identity.username);
  revalidatePath("/learning/tutor-chat");
}
