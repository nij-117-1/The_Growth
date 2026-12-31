// src/features/agent-builder/components/chat/agent-groups.ts
/**
 * Pure logic for the agent picker: which agents belong to which group, and which
 * ones a search matches. No React here, so it can be tested in plain Node.
 */

export interface HeaderAgent {
  id: string;
  name: string;
  kind: "agent" | "a2a";
  /** Model name shown next to the agent so the reader knows what answers. */
  model?: string;
  /** What the agent is for. Shown under its name in the picker and matched by search. */
  description?: string;
  prebuilt?: boolean;
  personal?: boolean;
  /** Talk-only agent: no tools. Shows a Persona badge. */
  persona?: boolean;
  disabled?: boolean;
  /** Set when it was merged into another agent: only its old chats remain. */
  replacedBy?: { id: string; name: string };
}

export const AGENT_GROUPS: ReadonlyArray<{ label: string; has: (agent: HeaderAgent) => boolean }> = [
  { label: "Prebuilt", has: (agent) => Boolean(agent.prebuilt) && !agent.disabled },
  { label: "Your own", has: (agent) => Boolean(agent.personal) && !agent.disabled },
  { label: "Shared", has: (agent) => !agent.prebuilt && !agent.personal && !agent.disabled },
  { label: "Turned off", has: (agent) => Boolean(agent.disabled) && !agent.replacedBy },
  { label: "Old chats", has: (agent) => Boolean(agent.replacedBy) },
];

/** Shown as a search box only when the list is long enough to need one. */
export const SEARCH_THRESHOLD = 6;

export interface AgentGroup {
  label: string;
  agents: HeaderAgent[];
}

/** Agents whose name, description, or model contain the query (case-insensitive). An empty query matches all. */
export function matchAgents(agents: HeaderAgent[], query: string): HeaderAgent[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return agents;
  return agents.filter((agent) =>
    [agent.name, agent.description ?? "", agent.model ?? ""].join(" ").toLowerCase().includes(needle),
  );
}

/** The non-empty groups, in display order, for the agents that match the query. */
export function groupAgents(agents: HeaderAgent[], query: string): AgentGroup[] {
  const matches = matchAgents(agents, query);
  return AGENT_GROUPS.map((group) => ({ label: group.label, agents: matches.filter(group.has) })).filter(
    (group) => group.agents.length > 0,
  );
}
