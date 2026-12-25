// src/features/agent-builder/actions/a2a-agent-actions.ts
"use server";

/**
 * Server actions for the A2A Agents page. Each action requires an
 * administrator before touching the store. Agent cards are fetched on the server.
 */
import { revalidatePath } from "next/cache";
import { ADMIN_ONLY_ERROR, agentAdmin } from "../lib/admin";
import {
  createA2AAgent,
  deleteA2AAgent,
  getA2AAgent,
  updateA2AAgent,
} from "../lib/a2a-agent-store";
import { fetchAgentCard } from "../lib/a2a-client";

export type A2AActionResult = { ok: true } | { ok: false; error: string };

function refreshPages() {
  revalidatePath("/agent-builder/a2a");
  revalidatePath("/chat/agents");
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export async function addA2AAgentAction(sourceUrl: string): Promise<A2AActionResult> {
  if (!(await agentAdmin())) return { ok: false, error: ADMIN_ONLY_ERROR };
  try {
    const card = await fetchAgentCard(sourceUrl);
    await createA2AAgent({ sourceUrl: sourceUrl.trim(), ...card });
    refreshPages();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function refreshA2AAgentAction(id: string): Promise<A2AActionResult> {
  if (!(await agentAdmin())) return { ok: false, error: ADMIN_ONLY_ERROR };
  try {
    const current = await getA2AAgent(id);
    if (!current) return { ok: false, error: "This A2A agent no longer exists." };
    const card = await fetchAgentCard(current.sourceUrl);
    await updateA2AAgent(id, { sourceUrl: current.sourceUrl, ...card });
    refreshPages();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function removeA2AAgentAction(id: string): Promise<A2AActionResult> {
  if (!(await agentAdmin())) return { ok: false, error: ADMIN_ONLY_ERROR };
  const removed = await deleteA2AAgent(id);
  if (!removed) return { ok: false, error: "This A2A agent no longer exists." };
  refreshPages();
  return { ok: true };
}
