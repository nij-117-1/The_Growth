"use server";

// src/features/utilities/live-transcription/actions/sessions.ts
/** Server actions for Live Transcription sessions and their notes. Scoped to the signed-in user. */
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  createSession,
  deleteSession,
  getSession,
  listSessions,
  mutateSession,
  setNotes,
} from "../lib/store";
import { notesSchema, type ActionResult, type SessionNotes, type TranscriptSession } from "../types";

const TITLE_MAX = 120;

function failure(error: unknown, fallback: string): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : fallback };
}

function cleanTitle(raw: string): string | null {
  const title = raw.trim();
  if (!title || title.length > TITLE_MAX) return null;
  return title;
}

function defaultTitle(now = new Date()): string {
  return `Session ${now.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}`;
}

export async function loadSessionsAction(): Promise<ActionResult<TranscriptSession[]>> {
  try {
    const { username } = await getCurrentIdentity();
    return { ok: true, data: await listSessions(username) };
  } catch (error) {
    return failure(error, "Could not load sessions.");
  }
}

export async function createSessionAction(title?: string): Promise<ActionResult<TranscriptSession>> {
  try {
    const { username } = await getCurrentIdentity();
    const name = title === undefined ? defaultTitle() : cleanTitle(title);
    if (!name) return { ok: false, error: `Give the session a name up to ${TITLE_MAX} characters.` };
    return { ok: true, data: await createSession(username, name) };
  } catch (error) {
    return failure(error, "Could not create the session.");
  }
}

export async function renameSessionAction(id: string, title: string): Promise<ActionResult<TranscriptSession>> {
  try {
    const { username } = await getCurrentIdentity();
    const name = cleanTitle(title);
    if (!name) return { ok: false, error: `Give the session a name up to ${TITLE_MAX} characters.` };
    const updated = await mutateSession(username, id, (session) => {
      session.title = name;
    });
    if (!updated) return { ok: false, error: "This session no longer exists." };
    return { ok: true, data: updated };
  } catch (error) {
    return failure(error, "Could not rename the session.");
  }
}

export async function deleteSessionAction(id: string): Promise<ActionResult<null>> {
  try {
    const { username } = await getCurrentIdentity();
    await deleteSession(username, id);
    return { ok: true, data: null };
  } catch (error) {
    return failure(error, "Could not delete the session.");
  }
}

const NOTES_INSTRUCTIONS = `You write study and meeting notes from a spoken transcript.
- Write the notes in the same language as the transcript. If the transcript mixes languages, use the dominant one.
- summary: two to four sentences on what the speech was about.
- keyPoints: the main ideas, facts, or decisions, in the order they came up.
- actionItems: tasks someone committed to or needs to do. Leave empty if there are none.
- openQuestions: questions raised but not answered. Leave empty if there are none.
- Do not add anything the transcript does not say.`;

/** Writes structured notes from the session's transcript and saves them on the session. */
export async function generateNotesAction(id: string): Promise<ActionResult<SessionNotes>> {
  try {
    const { username } = await getCurrentIdentity();
    const session = await getSession(username, id);
    if (!session) return { ok: false, error: "This session no longer exists." };

    const transcript = session.segments
      .map((segment) => segment.text)
      .join("\n")
      .trim();
    if (!transcript) return { ok: false, error: "There is no speech in this session yet." };

    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: NOTES_INSTRUCTIONS,
      sections: [{ label: "Transcript", value: transcript }],
      schema: notesSchema,
      toolName: "save_session_notes",
      toolDescription: "Save the summary, key points, action items and open questions for this transcript.",
      temperature: 0.2,
      maxTokens: 2000,
      masterSubject: null,
    });
    if (!result.ok) return { ok: false, error: result.error };

    const notes: SessionNotes = { ...result.data, generatedAt: new Date().toISOString() };
    const updated = await setNotes(username, id, notes);
    if (!updated) return { ok: false, error: "This session no longer exists." };
    return { ok: true, data: notes };
  } catch (error) {
    return failure(error, "Could not generate notes.");
  }
}
