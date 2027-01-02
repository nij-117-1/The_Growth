// src/features/agent-builder/actions/prebuilt-actions.ts
"use server";

/** Switching prebuilt agents on and off, and their model and system prompt. Any signed-in user, for themselves only. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { resolveProfileById } from "@/features/ai/lib/llm";
import type { AiProfileView } from "@/features/ai/types";
import { cleanEdits, type AgentEdits, type Editable } from "../lib/agent-edits";
import { isCardTool, mixesWebAndPrivate, toolCatalog, webToolNames } from "../lib/agent-tools";
import { findPrebuilt } from "../prebuilt/registry";
import { agentAdmin } from "../lib/admin";
import { CARD_TOOLS, type CardToolName } from "../lib/cards";
import { readChoices, saveChoice } from "../lib/memory-store";
import { abilitiesFor, type Abilities } from "../lib/memory-text";
import { parseCardDefinitions } from "../lib/custom-cards";
import { agentForm, cleanAgentForm, FORM_LIMITS, startFormProblem } from "../lib/start-form";
import type { PrebuiltAgent } from "../prebuilt/types";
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
  /** Null for a skill coach, which only takes a model here. */
  agent: EditableAgent | null;
  /** Only administrators may have AI write card schemas. */
  canWriteCards: boolean;
  /** The user's memory choices for this agent, the same ones the chat's Memory panel changes. */
  memory: MemoryChoice;
}

export type MemoryChoice = Abilities & { everywhere: boolean };

export interface EditableTool {
  name: string;
  description: string;
  /** One of the agent's own tools in the app. */
  own: boolean;
  card: boolean;
  web: boolean;
  asksFirst: boolean;
  /** A built-in card written as a custom card, ready to copy and change. */
  definition?: string;
}

export interface EditableAgent {
  defaults: Required<Editable>;
  edits: AgentEdits;
  tools: EditableTool[];
}

function cardDefinition(name: string): string {
  const card = CARD_TOOLS[name as CardToolName];
  const parameters: Record<string, unknown> = z.toJSONSchema(card.schema);
  delete parameters.$schema;
  return JSON.stringify({ name: `my_${name.replace(/^show_/, "")}`, description: card.description, parameters }, null, 2);
}

const ownToolNames = (agent: PrebuiltAgent, username: string) => Object.keys(agent.tools?.({ username }) ?? {});

function editableAgent(agent: PrebuiltAgent, username: string, edits: AgentEdits): EditableAgent {
  const own = new Set(ownToolNames(agent, username));
  const web = webToolNames(username);
  return {
    defaults: {
      name: agent.name,
      description: agent.description,
      starters: agent.starters,
      canvas: agent.canvas ?? false,
      keyConcepts: agent.keyConcepts ?? false,
      diagram: agent.diagram ?? false,
      followUps: agent.followUps ?? [],
      form: cleanAgentForm(agentForm(agent)),
    },
    edits,
    tools: Object.entries(toolCatalog(username)).map(([name, tool]) => ({
      name,
      description: tool.description ?? "",
      own: own.has(name),
      card: isCardTool(name),
      web: web.has(name),
      asksFirst: Boolean(tool.requireApproval),
      ...(isCardTool(name) ? { definition: cardDefinition(name) } : {}),
    })),
  };
}

export async function loadPrebuiltSettingsAction(id: string): Promise<LoadedPrebuiltSettings | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  try {
    // The app's own version, so "reset" and "unchanged" compare against it.
    const definition = findPrebuilt(id) ?? (await findAgentDefinition(id, username));
    if (!definition) return { ok: false, error: "This agent no longer exists." };
    const [own, models, choices] = await Promise.all([prebuiltSettings(username, id), loadModelChoices(), readChoices(username)]);
    return {
      ok: true,
      profileId: own.profileId,
      instructions: own.instructions || definition.instructions,
      defaultInstructions: definition.instructions,
      canEditPrompt: !coachSubjectId(id),
      profiles: models.profiles,
      sharedConfigured: models.sharedConfigured,
      agent: coachSubjectId(id) ? null : editableAgent(definition, username, own.edits ?? {}),
      canWriteCards: Boolean(await agentAdmin()),
      memory: { ...abilitiesFor({ owner: username, memoryEnabled: definition.memory ?? false }, choices[id]).on, everywhere: choices[id]?.everywhere ?? false },
    };
  } catch (error) {
    console.error("Could not load the agent's settings", error);
    return { ok: false, error: "Could not load the settings. Try again." };
  }
}

/** Saves the model and system prompt, and switches the agent on when `turnOn` is set. */
export async function savePrebuiltSettingsAction(
  id: string,
  input: { profileId: string; instructions: string; edits?: AgentEdits; cards?: string[]; memory?: MemoryChoice },
  turnOn: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  const profileId = String(input.profileId ?? "");
  const instructions = String(input.instructions ?? "").trim();
  if (instructions.length > MAX_INSTRUCTIONS) return { ok: false, error: `Keep the system prompt under ${MAX_INSTRUCTIONS} characters.` };
  try {
    const definition = findPrebuilt(id) ?? (await findAgentDefinition(id, username));
    if (!definition) return { ok: false, error: "This agent no longer exists." };
    let edits: AgentEdits = {};
    if (!coachSubjectId(id)) {
      const own = ownToolNames(definition, username);
      // Each is checked here, so a broken schema is reported instead of silently dropped.
      const custom = parseCardDefinitions((Array.isArray(input.cards) ? input.cards : []).map(String).filter((text) => text.trim()));
      if (typeof custom === "string") return { ok: false, error: custom };
      const formProblem = startFormProblem(input.edits?.form, FORM_LIMITS.readyMadeFields);
      if (formProblem) return { ok: false, error: formProblem };
      edits = cleanEdits({ ...input.edits, custom }, definition, own);
      const tools = [...own.filter((name) => !edits.off?.includes(name)), ...(edits.added ?? [])];
      if (mixesWebAndPrivate(tools, webToolNames(username))) {
        return { ok: false, error: "One agent cannot have both web tools and tools for your own data. A web page could tell it to leak that data." };
      }
    }
    if (profileId && !(await resolveProfileById(username, profileId))) return { ok: false, error: "That model profile no longer exists. Pick another one." };
    // An unchanged or emptied prompt is not stored, so the agent keeps getting the app's updates.
    const custom = coachSubjectId(id) || instructions === definition.instructions.trim() ? "" : instructions;
    await setPrebuiltSettings(username, id, { profileId, instructions: custom, updatedAt: new Date().toISOString(), ...(Object.keys(edits).length ? { edits } : {}) });
    // Sent only when changed here, so an untouched agent keeps following its default.
    if (input.memory) {
      const { memory, profile, dashboard, everywhere } = input.memory;
      await saveChoice(username, id, { memory: memory === true, profile: profile === true, dashboard: dashboard === true, everywhere: everywhere === true });
    }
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
