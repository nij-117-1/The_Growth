// src/features/practice/foresight-trainer/lib/session.ts
/**
 * Pure helpers for a running scenario: the composer's readiness, the chat text for each scene and
 * decision, and the transcript export. No model call and no React.
 */
import type { ForesightSession, ProgressReport, Scene } from "../types";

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

/** The end report as Markdown: what to work on first, then the patterns as collapsible items. */
export function reportMarkdown(report: ProgressReport): string {
  const lines = [
    "## How you grew",
    "",
    report.overall_growth,
    "",
    "## Work on next",
    "",
    report.recommended_focus,
    "",
    "## Your patterns",
    "",
    "### Critical blind spot",
    "",
    report.critical_blind_spot,
    "",
    "### Best moment",
    "",
    report.best_moment,
    "",
    "### Dominant pattern",
    "",
    report.dominant_pattern,
    "",
  ];
  if (report.underused_strengths.length > 0) {
    lines.push("### Underused strengths", "", ...report.underused_strengths.map((item) => `- ${item}`), "");
  }
  lines.push("### Score trend", "", report.score_trend);
  return lines.join("\n");
}

/** The story so far as one document: each scene and decision, separated by rules. */
export function storyMarkdown(log: ForesightSession["log"]): string {
  return log.map((message) => message.content).join("\n\n---\n\n");
}

/** The scenario, its report, scores, and story, as Markdown for saving or copying out of the page. */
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
  ];
  if (report) {
    lines.push(`**Archetype:** ${report.archetype} (${report.skill_assessment})`, "", reportMarkdown(report), "");
  }
  if (history.length > 0) {
    lines.push("## Scores", "");
    for (const record of history) {
      lines.push(`- Scene ${record.scene_number}: ${record.overall_score.toFixed(1)}/10 (${record.choice_made})`);
    }
    lines.push("");
  }
  lines.push("## Story", "");
  let scene = 0;
  for (const message of log) {
    if (message.role === "assistant") scene += 1;
    const title = message.role === "assistant" ? `Scene ${scene}` : `Your decision in scene ${scene}`;
    const body = message.content.replace(/^\*\*(Scene \d+)\*\*\s*/, "");
    lines.push(`### ${title}`, "", body, "");
  }
  return lines.join("\n").trimEnd() + "\n";
}
