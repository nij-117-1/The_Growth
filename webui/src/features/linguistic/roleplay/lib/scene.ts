/**
 * Pure, client-safe helpers for roleplay scenes: limits, the learner's goal, persona names,
 * and the plain-text export of a chat.
 */
import type { RoleplayUiMessage } from "../types";

export const PERSONA_MAX = 5000;
export const MESSAGE_MAX = 2000;
export const ROLE_NAME_MAX = 200;
export const HINT_MAX = 300;
export const INSTRUCTIONS_MAX = 1000;
/** Earlier turns sent to the model. Older ones are left out so long chats keep working. */
export const HISTORY_LIMIT = 40;

/** The "Goal for the learner: …" sentence of a persona, when it has one. */
export function goalFrom(prompt: string): string | null {
  const match = /goal for the learner\s*:\s*([^\n]+)/i.exec(prompt);
  const goal = match?.[1].trim();
  return goal ? goal.charAt(0).toUpperCase() + goal.slice(1) : null;
}

/** Storage key for a persona name: lower case, spaces become underscores. */
/** The persona text without its "Goal for the learner: …" line, for places that show the goal on its own. */
export function characterFrom(prompt: string): string {
  return prompt.replace(/^[ \t]*goal for the learner\s*:[^\n]*(\n|$)/gim, "").trim();
}

export function roleKey(name: string): string {
  return name.toLowerCase().replace(/ /g, "_");
}

/** "grumpy_waiter" → "Grumpy waiter". */
export function roleLabel(name: string): string {
  const spaced = name.replace(/_+/g, " ").trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : name;
}

/** `name`, or `name_2`, `name_3`… when the key is already taken. */
export function freeName(name: string, takenKeys: readonly string[]): string {
  let candidate = name;
  for (let n = 2; takenKeys.includes(roleKey(candidate)); n++) candidate = `${name}_${n}`;
  return candidate;
}

/** Markdown export of a conversation, with the coach notes as quotes. */
export function chatToMarkdown(title: string, messages: readonly RoleplayUiMessage[]): string {
  const parts = [`# ${title}`];
  for (const message of messages) {
    parts.push(`**${message.role === "user" ? "You" : "Character"}:** ${message.content.trim()}`);
    const feedback = message.feedback;
    if (!feedback) continue;
    const notes = [
      `Coach, fluency ${feedback.fluency_score}/10: ${feedback.linguistic_critique.trim()}`,
      ...feedback.suggested_strategies.map((strategy) => `- ${strategy}`),
    ];
    parts.push(notes.join("\n").replace(/^/gm, "> "));
  }
  return `${parts.join("\n\n")}\n`;
}
