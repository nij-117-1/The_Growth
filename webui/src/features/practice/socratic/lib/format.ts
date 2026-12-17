// src/features/practice/socratic/lib/format.ts
/**
 * Turns a challenge or wrap-up into the Markdown shown in the chat, and builds
 * the history text sent back to the model. Safe for client and server.
 */
import type { SocraticChallenge, SocraticSynthesis } from "../types";
import { HISTORY_LIMIT } from "../types";

export function formatChallenge(challenge: SocraticChallenge): string {
  const parts: string[] = [
    challenge.logical_fallacy_check
      ? `**Fallacy check:** ${challenge.logical_fallacy_check}`
      : "**Fallacy check:** None detected",
  ];
  if (challenge.hidden_assumption) parts.push(`**Hidden assumption:** ${challenge.hidden_assumption}`);
  if (challenge.strongest_counterargument) {
    parts.push(`**Strongest case against it:** ${challenge.strongest_counterargument}`);
  }
  if (challenge.both_sides_view) parts.push(`**Both sides:** ${challenge.both_sides_view}`);
  if (challenge.probing_question) parts.push(`**Question for you:** ${challenge.probing_question}`);
  return parts.join("\n\n");
}

export function formatSynthesis(synthesis: SocraticSynthesis): string {
  const parts: string[] = [];
  if (synthesis.strongest_case_for_user_view) {
    parts.push(`**Strongest case for your view:** ${synthesis.strongest_case_for_user_view}`);
  }
  if (synthesis.strongest_case_against_user_view) {
    parts.push(`**Strongest case against it:** ${synthesis.strongest_case_against_user_view}`);
  }
  if (synthesis.shared_ground) parts.push(`**Common ground:** ${synthesis.shared_ground}`);
  if (synthesis.unresolved_questions.length > 0) {
    parts.push(
      `**Still open:**\n\n${synthesis.unresolved_questions.map((item) => `- ${item}`).join("\n")}`,
    );
  }
  if (synthesis.refined_position) parts.push(`**Refined position:** ${synthesis.refined_position}`);
  return parts.join("\n\n");
}

/** Builds "User:" / "AI:" history lines from the chat, keeping only the most recent turns. */
export function toHistory(messages: { role: "user" | "assistant"; content: string }[]): string[] {
  return messages
    .filter((message) => message.content.trim() !== "")
    .slice(-HISTORY_LIMIT)
    .map((message) => (message.role === "user" ? `User: ${message.content}` : `AI: ${message.content}`));
}

export function formatHistory(lines: string[]): string {
  return lines.length === 0 ? "No prior history." : lines.join("\n");
}
