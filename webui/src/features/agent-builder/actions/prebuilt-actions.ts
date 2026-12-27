// src/features/agent-builder/actions/prebuilt-actions.ts
"use server";

/** Switching prebuilt agents on and off. Any signed-in user, for themselves only. */
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { findAgentDefinition } from "../lib/definitions";
import { setPrebuiltEnabled } from "../lib/prebuilt-store";
import { ALWAYS_ON_IDS } from "../prebuilt/types";

export async function setPrebuiltAgentAction(id: string, enabled: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const identity = await validateIdentity();
  if (!(await findAgentDefinition(id, identity.username))) return { ok: false, error: "This agent no longer exists." };
  if (!enabled && ALWAYS_ON_IDS.includes(id)) return { ok: false, error: "This agent is always on." };
  try {
    await setPrebuiltEnabled(identity.username, id, enabled === true);
  } catch (error) {
    console.error("Could not switch the agent", error);
    return { ok: false, error: "Could not save your choice. Try again." };
  }
  revalidatePath("/agent-builder/setup");
  revalidatePath("/chat/agents");
  revalidatePath("/dashboard");
  return { ok: true };
}
