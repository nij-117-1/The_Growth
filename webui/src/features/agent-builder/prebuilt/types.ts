// src/features/agent-builder/prebuilt/types.ts
/**
 * A prebuilt agent is defined in code, switched on per user, and runs with that
 * user's own model. Its tools act only on that user's data.
 */
import type { Tool } from "@mastra/core/tools";

export const PREBUILT_CATEGORIES = ["General", "Learning", "Productivity", "Practice and language", "Writing and prompts"] as const;
export type PrebuiltCategory = (typeof PREBUILT_CATEGORIES)[number];

export interface PrebuiltContext {
  /** The signed-in user, taken from the session. Never an argument the model can set. */
  username: string;
}

import type { FormField } from "../lib/start-form";

/** A value the user sets for one conversation, sent to the model with every message. */
export interface ChatSettingField {
  key: string;
  label: string;
  placeholder?: string;
  maxLength: number;
  multiline?: boolean;
  /** Shown as a dropdown with these choices. */
  options?: string[];
}

/** A one-tap request offered under the latest reply. */
export interface FollowUp {
  label: string;
  message: string;
}

/** Agents every user has, without switching them on. */
export const ALWAYS_ON_IDS: readonly string[] = ["builtin-assistant", "builtin-explainer"];

/** The agent chat opens with when the user has not chosen one. */
export const DEFAULT_AGENT_ID = "builtin-assistant";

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
  /** Memory is on by default. Every user can switch memory, profile and dashboard per agent. */
  memory?: boolean;
  /** New chats start with the canvas on. */
  canvas?: boolean;
  /** New chats start with diagrams on. Each chat can switch them. */
  diagram?: boolean;
  settings?: ChatSettingField[];
  /** Asked before a new chat starts. */
  form?: FormField[];
  followUps?: FollowUp[];
  /** Lists the key concepts under each reply, with one more model call per reply. */
  keyConcepts?: boolean;
  /** Renders $...$ as maths. Off by default, so prices stay prices. */
  math?: boolean;
  /** Adds the user's active master subject to the instructions. */
  usesMasterSubject?: boolean;
  /** Keeps these chats out of the traces administrators can read. */
  untraced?: boolean;
  /** Changes when the definition itself changes (a skill coach follows its skill), so a cached runtime is rebuilt. */
  version?: string;
}
