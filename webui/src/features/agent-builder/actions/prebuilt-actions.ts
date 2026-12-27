// src/features/agent-builder/actions/prebuilt-actions.ts
"use server";

/** Switching prebuilt agents on and off, and their model and system prompt. Any signed-in user, for themselves only. */
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { resolveProfileById } from "@/features/ai/lib/llm";
import type { AiProfileView } from "@/features/ai/types";
import { coachSubjectId } from "../lib/coach-id";
import { findAgentDefinition } from "../lib/definitions";
import { loadModelChoices } from "../lib/editor-data";
import { prebuiltSettings, setPrebuiltEnabled, setPrebuiltSettings } from "../lib/prebuilt-store";
import { saveSkillOff } from "../lib/skill-scope-store";
import { ALWAYS_ON_IDS } from "../prebuilt/types";

export async function setPrebuiltAgentAction(id: string, enabled: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const identity = await validateIdentity();
  if (!(await findAgentDefinition(id, identity.username))) return { ok: false, error: "This agent no longer exists." };
  if (!enabled && ALWAYS_ON_IDS.includes(id)) return { ok: false, error: "This agent is always on." };
  try {
    await setPrebuiltEnabled(identity.username, id, enabled === true);
    if (enabled) await turnOnHere(identity.username, id);
  } catch (error) {
    console.error("Could not switch the agent", error);
    return { ok: false, error: "Could not save your choice. Try again." };
  }
  refresh();
  return { ok: true };
}

/** Switching an agent on means wanting it now, so the active skill no longer has it off. */
async function turnOnHere(username: string, id: string) {
  const { activeId } = await getMasterSubjectScope(username);
  if (activeId) await saveSkillOff(username, id, activeId, false);
}

function refresh() {
  revalidatePath("/agent-builder/setup");
  revalidatePath("/chat/agents");
  revalidatePath("/dashboard");
}

const MAX_INSTRUCTIONS = 20000;

export interface LoadedPrebuiltSettings {
  ok: true;
  profileId: string;
  instructions: string;
  defaultInstructions: string;
  /** False for a skill coach, whose prompt is built from its goal, focus and style. */
  canEditPrompt: boolean;
  profiles: AiProfileView[];
  sharedConfigured: boolean;
}

export async function loadPrebuiltSettingsAction(id: string): Promise<LoadedPrebuiltSettings | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  try {
    const definition = await findAgentDefinition(id, username);
    if (!definition) return { ok: false, error: "This agent no longer exists." };
    const [own, models] = await Promise.all([prebuiltSettings(username, id), loadModelChoices()]);
    return {
      ok: true,
      profileId: own.profileId,
      instructions: own.instructions || definition.instructions,
      defaultInstructions: definition.instructions,
      canEditPrompt: !coachSubjectId(id),
      profiles: models.profiles,
      sharedConfigured: models.sharedConfigured,
    };
  } catch (error) {
    console.error("Could not load the agent's settings", error);
    return { ok: false, error: "Could not load the settings. Try again." };
  }
}

/** Saves the model and system prompt, and switches the agent on when `turnOn` is set. */
export async function savePrebuiltSettingsAction(
  id: string,
  input: { profileId: string; instructions: string },
  turnOn: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  const profileId = String(input.profileId ?? "");
  const instructions = String(input.instructions ?? "").trim();
  if (instructions.length > MAX_INSTRUCTIONS) return { ok: false, error: `Keep the system prompt under ${MAX_INSTRUCTIONS} characters.` };
  try {
    const definition = await findAgentDefinition(id, username);
    if (!definition) return { ok: false, error: "This agent no longer exists." };
    if (profileId && !(await resolveProfileById(username, profileId))) return { ok: false, error: "That model profile no longer exists. Pick another one." };
    // An unchanged or emptied prompt is not stored, so the agent keeps getting the app's updates.
    const custom = coachSubjectId(id) || instructions === definition.instructions.trim() ? "" : instructions;
    await setPrebuiltSettings(username, id, { profileId, instructions: custom, updatedAt: new Date().toISOString() });
    if (turnOn) {
      await setPrebuiltEnabled(username, id, true);
      await turnOnHere(username, id);
    }
    refresh();
    return { ok: true };
  } catch (error) {
    console.error("Could not save the agent's settings", error);
    return { ok: false, error: "Could not save your settings. Try again." };
  }
}
