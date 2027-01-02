/** The tools a ready-made agent can be given: the display cards and the other agents' app tools. Server only. */
import "server-only";
import type { Tool } from "@mastra/core/tools";
import { cardTools } from "../prebuilt/cards";
import { researcherTools } from "../prebuilt/agents/explore/researcher-tools";
import { PREBUILT_AGENTS } from "../prebuilt/registry";
import type { PrebuiltAgent } from "../prebuilt/types";
import type { AgentEdits } from "./agent-edits";
import { CARD_TOOLS, type CardToolName } from "./cards";

/** Building tools does no I/O. */
export function toolCatalog(username: string): Record<string, Tool> {
  return Object.assign(
    cardTools(...(Object.keys(CARD_TOOLS) as CardToolName[])),
    ...PREBUILT_AGENTS.map((agent) => agent.tools?.({ username }) ?? {}),
  );
}

export const isCardTool = (name: string) => Object.hasOwn(CARD_TOOLS, name);

/** Tools that read the open web. */
export const webToolNames = (username: string) => new Set(Object.keys(researcherTools(username)));

/**
 * A web page can carry hidden instructions, so one agent never gets both the web and the
 * user's own data (docs/v3.2/agents_app.md). Cards read nothing and do not count.
 */
export function mixesWebAndPrivate(tools: readonly string[], web: ReadonlySet<string>): boolean {
  const data = tools.filter((name) => !isCardTool(name));
  return data.some((name) => web.has(name)) && data.some((name) => !web.has(name));
}

/** The agent with this user's changes. */
export function editedAgent(agent: PrebuiltAgent, edits: AgentEdits | undefined): PrebuiltAgent {
  if (!edits || !Object.keys(edits).length) return agent;
  // Custom cards are added per run, from the saved settings.
  const { off = [], added = [], custom: _custom, followUpsOff, ...fields } = edits;
  const followUps = fields.followUps ?? agent.followUps;
  // An edited form already includes the chat settings.
  const changed = { ...agent, ...fields, ...(fields.form && { settings: undefined }), followUps: followUpsOff || !followUps?.length ? undefined : followUps };
  if (!off.length && !added.length) return changed;
  return {
    ...changed,
    tools: (context) => {
      const catalog = toolCatalog(context.username);
      const own = Object.entries(agent.tools?.(context) ?? {}).filter(([name]) => !off.includes(name));
      // A tool the app has since removed is skipped.
      const extra = added.flatMap((name) => (catalog[name] ? [[name, catalog[name]] as const] : []));
      return Object.fromEntries([...own, ...extra]);
    },
  };
}
