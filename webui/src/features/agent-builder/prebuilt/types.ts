// src/features/agent-builder/prebuilt/types.ts
/**
 * A prebuilt agent is defined in code, switched on per user, and runs with that
 * user's own model. Its tools act only on that user's data.
 */
import type { Tool } from "@mastra/core/tools";

export const PREBUILT_CATEGORIES = ["Learning", "Productivity", "Practice and language", "Writing and prompts"] as const;
export type PrebuiltCategory = (typeof PREBUILT_CATEGORIES)[number];

export interface PrebuiltContext {
  /** The signed-in user, taken from the session. Never an argument the model can set. */
  username: string;
}

export interface PrebuiltAgent {
  /** Stable, part of chat URLs and the memory key. Never change it once released. */
  id: `builtin-${string}`;
  name: string;
  /** One line for the card and the empty chat. */
  description: string;
  category: PrebuiltCategory;
  instructions: string;
  /** Up to four example prompts. */
  starters: string[];
  /** Built when the agent is loaded for a user. Make write tools with `writeTool`. */
  tools?: (context: PrebuiltContext) => Record<string, Tool>;
  /** Keeps a working memory per user across chats. */
  memory?: boolean;
}
