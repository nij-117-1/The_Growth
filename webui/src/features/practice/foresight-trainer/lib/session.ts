// src/features/practice/foresight-trainer/lib/session.ts
/**
 * Pure helpers for a running scenario: the composer's readiness, the chat text for each scene and
 * decision, and the transcript export. No model call and no React.
 */
import type { Scene, ForesightSession } from "../types";

/** The composer's option id when the user writes their own option. */
export const CUSTOM_OPTION_ID = "__custom__";

/** A decision can be committed once an option (or a written one) is chosen and the reasoning is written. */
export function isReadyToCommit(draft: ForesightSession["draft"]): boolean {
  const hasChoice =
    draft.optionId === CUSTOM_OPTION_ID ? draft.customChoice.trim().length > 0 : draft.optionId !== null;
  return hasChoice && draft.reasoning.trim().length > 0;
}

/**
 * The one thing still missing before the coach or the commit can run, in plain words. Null when the
 * draft is ready. The first gap found is named, so the user knows exactly what to do next.
 */
export function missingForCommit(draft: ForesightSession["draft"]): string | null {
  if (draft.optionId === null) return "Pick an option, or write your own, to continue.";
  if (draft.optionId === CUSTOM_OPTION_ID && draft.customChoice.trim() === "") {
    return "Write your own option to continue.";
  }
  if (draft.reasoning.trim() === "") return "Add your reasoning to continue.";
  return null;
}

/**
 * The chat text for a scene: the story only. The decision point, the time pressure, and the options
 * sit in the composer, not the chat.
 */
export function sceneMessage(sceneNumber: number, scene: Scene): string {
  return `**Scene ${sceneNumber}**\n\n${scene.scene_narrative}`;
}

/** The chat text for a committed decision: the choice, then the user's reasoning. */
export function decisionMessage(choice: string, reasoning: string): string {
  return `**Decision:** ${choice}\n\n${reasoning}`;
}

/** The scenario, its story, and the report, as Markdown for copying out of the page. */
export function transcriptMarkdown(session: ForesightSession): string {
  const { scenario, log, report, history } = session;
  const lines: string[] = [
    `# Foresight scenario: ${scenario.theme}`,
    "",
    `- Your role: ${scenario.role}`,
    `- Setting: ${scenario.setting}`,
    `- Difficulty: ${scenario.difficulty}`,
    `- Stakes: ${scenario.stakes}`,
    `- Scenes: ${scenario.max_scenes}`,
    "",
    "## Story",
    "",
  ];
  for (const message of log) {
    lines.push(`**${message.role === "user" ? "You" : "Story"}:** ${message.content}`, "");
  }
  if (history.length > 0) {
    lines.push("## Scores", "");
    for (const record of history) {
      lines.push(`- Scene ${record.scene_number}: ${record.overall_score.toFixed(1)}/10 (${record.choice_made})`);
    }
    lines.push("");
  }
  if (report) {
    lines.push(
      "## Report",
      "",
      `**Archetype:** ${report.archetype} (${report.skill_assessment})`,
      "",
      report.overall_growth,
      "",
      `**Recommended focus:** ${report.recommended_focus}`,
    );
  }
  return lines.join("\n").trimEnd() + "\n";
}
