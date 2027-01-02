// src/features/agent-builder/actions/agent-actions.ts
"use server";

/**
 * Server actions for the agent setup page. Agents are shared, so each action
 * requires an administrator before touching the agent store.
 */
import { revalidatePath } from "next/cache";
import { cleanStartForm, startFormProblem } from "../lib/start-form";
import { cleanFollowUps } from "../lib/agent-edits";
import { cleanCardTools } from "../lib/cards";
import { ADMIN_ONLY_ERROR, agentAdmin } from "../lib/admin";
import { resolveModelFields, type ModelFields } from "../lib/model-fields";
import { parseCardDefinition, parseCardDefinitions } from "../lib/custom-cards";
import { parseSkills } from "../lib/parse-skills";
import {
  createAgent,
  deleteAgent,
  getAgent,
  isApprovalLevel,
  listAgents,
  subAgentsWouldLoop,
  updateAgent,
  type AgentInput,
  type ApprovalLevel,
  type McpServerConfig,
} from "../lib/agent-store";

export type ActionResult = { ok: true } | { ok: false; error: string };
export type SaveAgentResult = { ok: true; id: string } | { ok: false; error: string };

const MCP_NAME_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

function parseMcpServers(raw: string): McpServerConfig[] | string {
  let rows: unknown;
  try {
    rows = JSON.parse(raw || "[]");
  } catch {
    return "MCP server list is malformed.";
  }
  if (!Array.isArray(rows)) return "MCP server list is malformed.";

  const seen = new Set<string>();
  const servers: McpServerConfig[] = [];
  for (const row of rows as Array<Record<string, unknown>>) {
    const name = String(row.name ?? "").trim();
    const url = String(row.url ?? "").trim();
    const token = String(row.token ?? "").trim();
    const tools = Array.isArray(row.tools) ? row.tools.map(String) : [];

    if (!MCP_NAME_PATTERN.test(name)) return `MCP server name "${name}" may use letters, digits, _ and - (max 40).`;
    if (seen.has(name)) return `MCP server name "${name}" is used more than once.`;
    if (!/^https?:\/\/.+/.test(url)) return `MCP server "${name}" needs an http:// or https:// URL.`;
    seen.add(name);

    const approvals: Record<string, ApprovalLevel> = {};
    const rawApprovals = row.approvals && typeof row.approvals === "object" ? (row.approvals as Record<string, unknown>) : {};
    for (const [tool, level] of Object.entries(rawApprovals)) {
      if (level === "none" || !tools.includes(tool)) continue;
      if (!isApprovalLevel(level)) return `Approval for "${tool}" must be user, admin, or both.`;
      approvals[tool] = level;
    }

    servers.push({ name, url, token, tools, approvals });
  }
  return servers;
}

function parseJson(value: FormDataEntryValue | null): unknown {
  try {
    return JSON.parse(String(value ?? "null"));
  } catch {
    return null;
  }
}

/** Fields that come from the form itself. The model fields come from the chosen profile. */
function parseInput(formData: FormData): Omit<AgentInput, keyof ModelFields> | string {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const instructions = String(formData.get("instructions") ?? "").trim();

  if (!name) return "Name is required.";
  if (name.length > 80) return "Name must be 80 characters or fewer.";
  if (!instructions) return "Instructions are required.";

  const mcpServers = parseMcpServers(String(formData.get("mcpServers") ?? "[]"));
  if (typeof mcpServers === "string") return mcpServers;

  const subAgentIds = [...new Set(formData.getAll("subAgentIds").map(String).filter(Boolean))];

  // A persona is talk-only: it keeps no tools, memory, skills, canvas, cards, or sub-agents, and it can join rooms.
  const persona = formData.get("persona") === "on";
  const chatRoomEligible = persona || formData.get("chatRoomEligible") === "on";
  const memoryEnabled = !persona && formData.get("memoryEnabled") === "on";
  const profileEnabled = !persona && formData.get("profileEnabled") === "on";
  const dashboardEnabled = !persona && formData.get("dashboardEnabled") === "on";
  const canvasEnabled = !persona && formData.get("canvasEnabled") === "on";
  const diagramEnabled = !persona && formData.get("diagramEnabled") === "on";
  const cardsEnabled = !persona && formData.get("cardsEnabled") === "on";
  // While cards are off, an unfinished definition must not block saving, so only valid ones are kept.
  const cardTexts = formData.getAll("cards").map(String).filter((text) => text.trim());
  const cards = parseCardDefinitions(cardsEnabled ? cardTexts : cardTexts.filter((text) => typeof parseCardDefinition(text) !== "string"));
  if (typeof cards === "string") return cards;

  const skills = parseSkills(String(formData.get("skills") ?? "[]"));
  if (typeof skills === "string") return skills;

  // One prompt per line. Blank lines are dropped; at most four are kept, each short enough to read on a phone.
  const starters = String(formData.get("starters") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4);
  if (starters.some((starter) => starter.length > 200)) return "Example prompts must be 200 characters or fewer.";

  let rawForm: unknown;
  try {
    rawForm = JSON.parse(String(formData.get("startForm") ?? "[]"));
  } catch {
    return "The start form is not readable.";
  }
  const formProblem = startFormProblem(rawForm);
  if (formProblem) return formProblem;
  const startForm = cleanStartForm(rawForm);

  // Left out by screens without these settings, such as the deck builder, so a save there keeps them.
  const extras: Pick<AgentInput, "builtInCards" | "followUps" | "keyConcepts"> = {};
  if (formData.has("builtInCards")) extras.builtInCards = persona ? [] : cleanCardTools(parseJson(formData.get("builtInCards")));
  if (formData.has("followUps")) extras.followUps = cleanFollowUps(parseJson(formData.get("followUps")));
  if (formData.has("keyConcepts")) extras.keyConcepts = formData.get("keyConcepts") === "on";

  if (persona) {
    return { ...extras, name, description, instructions, mcpServers: [], subAgentIds: [], memoryEnabled, profileEnabled, dashboardEnabled, canvasEnabled, diagramEnabled, cardsEnabled, cards, chatRoomEligible, persona, skills: [], starters, startForm };
  }
  return { ...extras, name, description, instructions, mcpServers, subAgentIds, memoryEnabled, profileEnabled, dashboardEnabled, canvasEnabled, diagramEnabled, cardsEnabled, cards, chatRoomEligible, persona, skills, starters, startForm };
}

async function checkSubAgents(id: string, subAgentIds: string[]): Promise<string | null> {
  if (subAgentIds.includes(id)) return "An agent cannot be its own sub-agent.";

  const agents = await listAgents();
  const known = new Set(agents.map((agent) => agent.id));
  if (subAgentIds.some((subId) => !known.has(subId))) {
    return "One of the selected sub-agents no longer exists. Pick the sub-agents again.";
  }
  if (subAgentsWouldLoop(agents, id, subAgentIds)) {
    return "Sub-agents cannot loop back to this agent. Remove one of the links.";
  }
  return null;
}

export async function saveAgentAction(formData: FormData): Promise<SaveAgentResult> {
  const identity = await agentAdmin();
  if (!identity) return { ok: false, error: ADMIN_ONLY_ERROR };

  const id = String(formData.get("id") ?? "");
  const parsed = parseInput(formData);
  if (typeof parsed === "string") return { ok: false, error: parsed };

  const current = id ? await getAgent(id) : undefined;
  if (id && !current) return { ok: false, error: "This agent no longer exists. Refresh the page and create it again." };

  const profileId = String(formData.get("profileId") ?? "").trim();
  const model = await resolveModelFields(identity.username, profileId, current);
  if (typeof model === "string") return { ok: false, error: model };

  const input: AgentInput = { ...parsed, ...model };

  const subAgentError = await checkSubAgents(id, input.subAgentIds);
  if (subAgentError) return { ok: false, error: subAgentError };

  let savedId = id;
  if (id) {
    const updated = await updateAgent(id, input);
    if (!updated) return { ok: false, error: "This agent no longer exists. Refresh the page and create it again." };
  } else {
    savedId = (await createAgent(input)).id;
  }

  revalidatePath("/agent-builder/setup");
  revalidatePath("/chat/agents");
  return { ok: true, id: savedId };
}

/** Copies an agent, including its stored key and tool tokens, which never reach the browser. */
export async function duplicateAgentAction(id: string): Promise<SaveAgentResult> {
  if (!(await agentAdmin())) return { ok: false, error: ADMIN_ONLY_ERROR };

  const source = await getAgent(id);
  if (!source) return { ok: false, error: "This agent no longer exists. Refresh the page." };

  const names = new Set((await listAgents()).map((agent) => agent.name));
  const base = source.name.slice(0, 70);
  let name = `${base} copy`;
  for (let n = 2; names.has(name); n += 1) name = `${base} copy ${n}`;

  // createAgent assigns a new id and timestamps over the copied ones.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- taken out so the copy gets its own.
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...input } = source;
  const copy = await createAgent({ ...input, name });

  revalidatePath("/agent-builder/setup");
  revalidatePath("/chat/agents");
  return { ok: true, id: copy.id };
}

export async function deleteAgentAction(id: string): Promise<ActionResult> {
  if (!(await agentAdmin())) return { ok: false, error: ADMIN_ONLY_ERROR };

  const removed = await deleteAgent(id);
  if (!removed) return { ok: false, error: "This agent no longer exists. Refresh the page." };

  revalidatePath("/agent-builder/setup");
  revalidatePath("/chat/agents");
  return { ok: true };
}
