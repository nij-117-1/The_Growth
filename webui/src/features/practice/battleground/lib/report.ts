/** Pure Markdown builders for the battle: briefing, intel, after-action review and full report. */
import type { BattlegroundSession } from "../types";
import { averageScorePercent } from "./archive";

/** "flanking_maneuver" reads as "flanking maneuver". */
export function label(text: string): string {
  return text.replace(/_/g, " ");
}

/** One item per line becomes a list, since Markdown would join plain lines into one paragraph. */
export function asBullets(text: string): string {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (/^([-*+]|\d+[.)])\s/.test(line) ? line : `- ${line}`))
    .join("\n");
}

/** The scenario the player needs before a first move. */
export function briefingMarkdown(session: BattlegroundSession): string {
  const { context } = session;
  const parts: [string, string][] = [
    ["Situation", context.scenario_context],
    ["Terrain and conditions", context.terrain],
    ["Rules of engagement", asBullets(session.rulesOfEngagement.join("\n"))],
    ["You", context.user_profile],
    ["Your opponent", context.opponent_profile],
  ];
  return parts
    .filter(([, value]) => value.trim())
    .map(([title, value]) => `#### ${title}\n\n${value}`)
    .join("\n\n");
}

export interface Debrief {
  summary: string;
  strengths: string[];
  mistakes: string[];
  opponent_read: string;
  drills: { title: string; how: string }[];
}

/** "##" sections and "###" items, so MarkdownContent can show the review as cards. */
export function debriefMarkdown(debrief: Debrief): string {
  const list = (items: string[]) => items.map((item) => `- ${item.replace(/\s*\n\s*/g, " ")}`).join("\n");
  const sections: [string, string][] = [
    ["Verdict", debrief.summary],
    ["What worked", list(debrief.strengths)],
    ["What cost you", list(debrief.mistakes)],
    ["How the opponent read you", debrief.opponent_read],
    ["Practise next", debrief.drills.map((drill) => `### ${drill.title}\n\n${drill.how}`).join("\n\n")],
  ];
  return sections
    .filter(([, value]) => value.trim())
    .map(([title, value]) => `## ${title}\n\n${value}`)
    .join("\n\n");
}

/** The whole battle as Markdown, for copying or saving. */
export function battleReport(session: BattlegroundSession): string {
  const { context, rounds } = session;
  const average = averageScorePercent(rounds);
  const header = [
    "# Battleground report",
    `**Domain:** ${context.domain} (${context.difficulty})`,
    `**Your style:** ${session.combatStyle}`,
    `**Expertise:** ${session.expertise}`,
    `**Mission:** ${session.missionObjective}`,
    `**Average score:** ${average === null ? "—" : `${average}%`}`,
    `**Result:** ${session.terminationReason || "In progress"}`,
  ];
  const roundBlocks = rounds.map(
    (item) =>
      `### Round ${item.round}: ${label(item.tactic)} (${Math.round(item.score * 100)}%)\n\n**Your move:** ${item.move}` +
      (item.feedback ? `\n\n**Feedback:** ${item.feedback}` : ""),
  );
  const review = session.debrief ? ["# After-action review", session.debrief] : [];
  return [...header, "## Rounds", ...roundBlocks, ...review].join("\n\n");
}
