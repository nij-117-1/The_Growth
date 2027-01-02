"use server";

/** What sits beside the signed-in user's own conversations: the canvas, the on/off switches and quiz answers. */
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { CanvasConflictError, changeCanvas, readCanvas, readCanvasVersion } from "../lib/canvas-store";
import type { CanvasView } from "../lib/canvas-text";
import { findOwnedThread, saveThreadCanvas, saveThreadDiagram, saveThreadQuizAnswer } from "../lib/chat-threads";
import { validAnswer } from "../lib/workspace";

export type CanvasResult = { ok: true; canvas: CanvasView } | { ok: false; error: string; conflict?: boolean };

const GONE = "This conversation no longer exists.";

async function owner(agentId: string, threadId: string): Promise<string | null> {
  const { username } = await validateIdentity();
  return (await findOwnedThread(agentId, threadId, username)) ? username : null;
}

async function result(run: () => Promise<CanvasView>): Promise<CanvasResult> {
  try {
    return { ok: true, canvas: await run() };
  } catch (error) {
    if (error instanceof CanvasConflictError) {
      return { ok: false, conflict: true, error: "The canvas changed while you were editing." };
    }
    console.error("Canvas action failed", error);
    return { ok: false, error: error instanceof Error ? error.message : "Could not reach the canvas. Try again." };
  }
}

export async function loadCanvas(agentId: string, threadId: string): Promise<CanvasResult> {
  const username = await owner(agentId, threadId);
  if (!username) return { ok: false, error: GONE };
  return result(() => readCanvas(username, threadId));
}

export async function loadCanvasVersion(
  agentId: string,
  threadId: string,
  version: number,
): Promise<{ ok: true; content: string } | { ok: false; error: string }> {
  const username = await owner(agentId, threadId);
  if (!username) return { ok: false, error: GONE };
  const content = await readCanvasVersion(username, threadId, version);
  return content === null ? { ok: false, error: "That version is no longer kept." } : { ok: true, content };
}

/** Saves the user's own edit as a new version. `baseVersion` is the one they started from. */
export async function saveCanvas(agentId: string, threadId: string, content: string, baseVersion: number): Promise<CanvasResult> {
  const username = await owner(agentId, threadId);
  if (!username) return { ok: false, error: GONE };
  if (typeof content !== "string" || !Number.isInteger(baseVersion)) return { ok: false, error: "Invalid canvas text." };
  return result(() => changeCanvas(username, threadId, "You", () => content, baseVersion));
}

/** Brings an old version back as a new version, so nothing is lost. */
export async function restoreCanvasVersion(agentId: string, threadId: string, version: number, baseVersion: number): Promise<CanvasResult> {
  const username = await owner(agentId, threadId);
  if (!username) return { ok: false, error: GONE };
  const content = await readCanvasVersion(username, threadId, version);
  if (content === null) return { ok: false, error: "That version is no longer kept." };
  return result(() => changeCanvas(username, threadId, "You", () => content, baseVersion));
}

/** Turns the canvas, and the agent's canvas tools, on or off for one conversation. */
export async function setChatCanvas(agentId: string, threadId: string, enabled: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await owner(agentId, threadId))) return { ok: false, error: GONE };
  try {
    await saveThreadCanvas(threadId, enabled === true);
    return { ok: true };
  } catch (error) {
    console.error("Could not switch the canvas", error);
    return { ok: false, error: "Could not save. Try again." };
  }
}

/** Turns diagrams, and the agent's diagram tool, on or off for one conversation. */
export async function setChatDiagram(agentId: string, threadId: string, enabled: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await owner(agentId, threadId))) return { ok: false, error: GONE };
  try {
    await saveThreadDiagram(threadId, enabled === true);
    return { ok: true };
  } catch (error) {
    console.error("Could not switch diagrams", error);
    return { ok: false, error: "Could not save. Try again." };
  }
}

/** Keeps a quiz choice with the conversation, so it is still there after closing the panel or reloading. */
export async function saveQuizAnswer(agentId: string, threadId: string, key: string, question: number, choice: number): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await owner(agentId, threadId))) return { ok: false, error: GONE };
  if (!validAnswer(key, question, choice)) return { ok: false, error: "Invalid answer." };
  try {
    await saveThreadQuizAnswer(threadId, key, question, choice);
    return { ok: true };
  } catch (error) {
    console.error("Could not save a quiz answer", error);
    return { ok: false, error: "Could not save your answer." };
  }
}
