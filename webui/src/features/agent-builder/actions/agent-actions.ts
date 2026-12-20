// src/features/agent-builder/actions/agent-actions.ts
"use server";

/**
 * Server actions for the agent setup page. Each action checks the session
 * before touching the agent store.
 */
import { revalidatePath } from "next/cache";
import { validateSkillMetadata } from "@mastra/core/skills";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { resolveProfileById } from "@/features/ai/lib/llm";
import { KEEP_CURRENT_MODEL } from "../lib/model-choice";
import { revealApiKey } from "@/features/ai/lib/store";
import {
  createAgent,
  deleteAgent,
  getAgent,
  isApprovalLevel,
  listAgents,
  subAgentsWouldLoop,
  updateAgent,
  type AgentConfig,
  type AgentInput,
  type ApprovalLevel,
  type McpServerConfig,
  type SkillConfig,
} from "../lib/agent-store";

export type ActionResult = { ok: true } | { ok: false; error: string };

const DEFAULT_BASE_URL = "https://api.openai.com/v1";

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

function parseSkills(raw: string): SkillConfig[] | string {
  let rows: unknown;
  try {
    rows = JSON.parse(raw || "[]");
  } catch {
    return "Skill list is malformed.";
  }
  if (!Array.isArray(rows)) return "Skill list is malformed.";

  const seen = new Set<string>();
  const skills: SkillConfig[] = [];
  for (const row of rows as Array<Record<string, unknown>>) {
    const name = String(row.name ?? "").trim();
    const description = String(row.description ?? "").trim();
    const instructions = String(row.instructions ?? "").trim();
    if (!name && !description && !instructions) continue;

    const result = validateSkillMetadata({ metadata: { name, description }, instructions });
    if (!result.valid) return `Skill "${name || "(unnamed)"}": ${result.errors.join(" ")}`;
    if (!instructions) return `Skill "${name}" needs instructions.`;
    if (seen.has(name)) return `Skill name "${name}" is used more than once.`;
    seen.add(name);
    skills.push({ name, description, instructions });
  }
  return skills;
}

/** Fields that come from the agent's model profile, not from the form itself. */
type ModelFields = Pick<AgentInput, "baseUrl" | "model" | "apiKey" | "profileId" | "profileUpdatedAt">;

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

  const memoryEnabled = formData.get("memoryEnabled") === "on";

  const skills = parseSkills(String(formData.get("skills") ?? "[]"));
  if (typeof skills === "string") return skills;

  // One prompt per line. Blank lines are dropped; at most four are kept, each short enough to read on a phone.
  const starters = String(formData.get("starters") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4);
  if (starters.some((starter) => starter.length > 200)) return "Example prompts must be 200 characters or fewer.";

  return { name, description, instructions, mcpServers, subAgentIds, memoryEnabled, skills, starters };
}

/**
 * Works out the model fields for a save. A chosen profile is copied into the agent
 * (model, base URL, and key), so the agent keeps working for every user who chats with it.
 * When editing with no new profile, the agent's current model stays as it is.
 */
async function resolveModelFields(
  username: string,
  profileId: string,
  current: AgentConfig | undefined,
): Promise<ModelFields | string> {
  if (!profileId || (current && profileId === KEEP_CURRENT_MODEL)) {
    if (!current) return "Choose a model profile.";
    return {
      baseUrl: current.baseUrl,
      model: current.model,
      apiKey: "",
      profileId: current.profileId,
      profileUpdatedAt: current.profileUpdatedAt,
    };
  }
  const profile = await resolveProfileById(username, profileId);
  if (!profile) return "That model profile no longer exists. Pick another one.";
  if (!profile.modelName.trim()) return "The chosen model profile has no model name. Edit it in AI Settings.";
  const apiKey = revealApiKey(profile).trim();
  if (!apiKey) return "The chosen model profile has no API key. Add one in AI Settings.";
  return {
    baseUrl: profile.baseUrl.trim() || DEFAULT_BASE_URL,
    model: profile.modelName.trim(),
    apiKey,
    profileId: profile.id,
    profileUpdatedAt: profile.updatedAt ?? undefined,
  };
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

export async function saveAgentAction(formData: FormData): Promise<ActionResult> {
  const identity = await validateIdentity();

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

  if (id) {
    const updated = await updateAgent(id, input);
    if (!updated) return { ok: false, error: "This agent no longer exists. Refresh the page and create it again." };
  } else {
    await createAgent(input);
  }

  revalidatePath("/agent-builder/setup");
  revalidatePath("/chat");
  return { ok: true };
}

export async function deleteAgentAction(id: string): Promise<ActionResult> {
  await validateIdentity();

  const removed = await deleteAgent(id);
  if (!removed) return { ok: false, error: "This agent no longer exists. Refresh the page." };

  revalidatePath("/agent-builder/setup");
  revalidatePath("/chat");
  return { ok: true };
}
