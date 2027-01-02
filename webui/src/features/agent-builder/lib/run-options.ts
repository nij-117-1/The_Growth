/** What one chat run gets on top of the cached agent: the canvas and the custom cards. Server only. */
import "server-only";
import { createTool, type Tool } from "@mastra/core/tools";
import { cardTools } from "../prebuilt/cards";
import type { AgentConfig } from "./agent-store";
import { canvasRunOptions } from "./canvas-tools";
import { CUSTOM_CARD_PREFIX } from "./custom-cards";
import { diagramRunOptions } from "./diagram-tools";

const CARD_INSTRUCTIONS = `## Cards
The user sees cards in a panel beside this chat. When a card tool's description fits, call it with the data instead of writing that data in the reply, then add only a short line. If a card has a list field, put every entry in one call. Otherwise call it once for each item.`;

function agentCardTools(config: AgentConfig): Record<string, Tool> {
  // Ready-made agents carry their built-in cards in their own tools, so they have none here.
  const builtIn = cardTools(...(config.builtInCards ?? []));
  if (!config.cardsEnabled) return builtIn;
  const custom = Object.fromEntries(
    (config.cards ?? []).map(({ name, description, parameters }) => {
      const id = `${CUSTOM_CARD_PREFIX}${name}`;
      return [id, createTool({ id, description, inputSchema: parameters as never, execute: async () => ({ shown: true }) }) as unknown as Tool];
    }),
  );
  return { ...builtIn, ...custom };
}

export async function runOptions(
  config: AgentConfig,
  username: string,
  thread: { id: string; metadata?: Record<string, unknown> | null },
) {
  const canvas = await canvasRunOptions(config, username, thread);
  const diagram = diagramRunOptions(config, thread.metadata);
  const cards = agentCardTools(config);
  const hasCards = Object.keys(cards).length > 0;
  if (!diagram && !hasCards) return canvas;
  return {
    toolsets: { ...canvas.toolsets, ...diagram?.toolsets, ...(hasCards ? { cards } : {}) },
    system: [canvas.system, diagram?.system, hasCards ? CARD_INSTRUCTIONS : ""].filter(Boolean).join("\n\n"),
  };
}
