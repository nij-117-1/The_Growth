// src/features/agent-builder/prebuilt/cards.ts
/** The display tools for the chat cards. They change nothing, so they never ask. */
import type { Tool } from "@mastra/core/tools";
import { CARD_TOOLS, type CardToolName } from "../lib/cards";
import { readTool } from "./define";

export function cardTools(...names: CardToolName[]): Record<string, Tool> {
  return Object.fromEntries(
    names.map((name) => [
      name,
      readTool({ id: name, description: CARD_TOOLS[name].description, input: CARD_TOOLS[name].schema, run: async () => ({ shown: true }) }),
    ]),
  );
}

/** Added to the instructions of an agent that has cards. */
export const CARD_RULE =
  "After showing a card, do not repeat its content in your text. Add only a short line, such as what to do next.";
