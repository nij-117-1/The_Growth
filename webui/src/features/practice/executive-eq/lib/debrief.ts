// src/features/practice/executive-eq/lib/debrief.ts
/**
 * Pure helpers for the debrief and the transcript export. No model call: every figure comes from
 * grades and messages the user already has on screen.
 */
import { statusImpacts, type ExecutiveEqSession, type StatusImpact, type StrategicGrade } from "../types";

const GRADE_POINTS: Record<StrategicGrade, number> = { A: 4, B: 3, C: 2, D: 1, F: 0 };

export type Trend = "improving" | "steady" | "slipping";

export interface Debrief {
  reviews: number;
  averagePoints: number | null;
  averageGrade: StrategicGrade | null;
  statusCounts: Record<StatusImpact, number>;
  /** Needs at least four reviews: compares the later half with the earlier half. */
  trend: Trend | null;
}

interface GradedReview {
  strategic_grade: StrategicGrade;
  status_impact: StatusImpact;
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function letterFor(points: number): StrategicGrade {
  if (points >= 3.5) return "A";
  if (points >= 2.5) return "B";
  if (points >= 1.5) return "C";
  if (points >= 0.5) return "D";
  return "F";
}

export function summarizeDebrief(reviews: readonly GradedReview[]): Debrief {
  const statusCounts = Object.fromEntries(statusImpacts.map((status) => [status, 0])) as Record<StatusImpact, number>;
  for (const review of reviews) statusCounts[review.status_impact] += 1;

  const points = reviews.map((review) => GRADE_POINTS[review.strategic_grade]);
  if (points.length === 0) {
    return { reviews: 0, averagePoints: null, averageGrade: null, statusCounts, trend: null };
  }

  const averagePoints = mean(points);
  let trend: Trend | null = null;
  if (points.length >= 4) {
    const half = Math.floor(points.length / 2);
    const change = mean(points.slice(half)) - mean(points.slice(0, half));
    trend = change >= 0.5 ? "improving" : change <= -0.5 ? "slipping" : "steady";
  }
  return {
    reviews: points.length,
    averagePoints,
    averageGrade: letterFor(averagePoints),
    statusCounts,
    trend,
  };
}

/** The conversation and grades as Markdown, for copying out of the page. */
export function transcriptMarkdown(session: ExecutiveEqSession): string {
  const { scenario, chatHistory, grades } = session;
  const npcName = scenario.npc_profile.name ?? "NPC";
  const npcTitle = scenario.npc_profile.title;

  const lines: string[] = [
    `# ${scenario.scenario_title}`,
    "",
    `- Your role: ${scenario.user_role}`,
    `- Strategic goal: ${scenario.narrative_arc}`,
    `- Learning focus: ${scenario.learning_focus}`,
    `- Difficulty: ${scenario.difficulty_level}`,
    `- Counterpart: ${npcName}${npcTitle ? `, ${npcTitle}` : ""}`,
    "",
    "## Conversation",
    "",
  ];
  for (const message of chatHistory) {
    lines.push(`**${message.role === "user" ? "You" : npcName}:** ${message.content}`, "");
  }
  if (grades.length > 0) {
    lines.push("## Coach grades", "", grades.map((grade) => grade.strategic_grade).join(", "), "");
  }
  return lines.join("\n").trimEnd() + "\n";
}
