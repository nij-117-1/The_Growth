/** Search and On/Off filter for the agent lists (Agents by skill, Prebuilt agents). Pure, so it can be tested in Node. */

export type OnFilter = "all" | "on" | "off";

export const ON_FILTERS: readonly { value: OnFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

export interface AgentSearchFields {
  name: string;
  description: string;
}

/** Keeps the agents whose name or description contains the query (case-insensitive) and whose on-state matches the filter. */
export function filterAgents<T extends AgentSearchFields>(
  agents: readonly T[],
  query: string,
  filter: OnFilter,
  isOn: (agent: T) => boolean,
): T[] {
  const needle = query.trim().toLowerCase();
  return agents.filter((agent) => {
    const on = isOn(agent);
    if (filter === "on" && !on) return false;
    if (filter === "off" && on) return false;
    if (!needle) return true;
    return agent.name.toLowerCase().includes(needle) || agent.description.toLowerCase().includes(needle);
  });
}
