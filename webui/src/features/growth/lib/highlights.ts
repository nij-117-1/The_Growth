// src/features/growth/lib/highlights.ts
/**
 * Turns the week's recap facts into short sentences the person can add to "What went well?"
 * with one tap. Pure: no reads, no model. Only facts that happened are offered.
 */
import { REVIEW_TEXT_MAX } from "./reviews";

/** The part of the week recap this needs. Kept structural so this file has no server imports. */
export interface RecapFacts {
  path: { sessions: number; days: number } | null;
  gymDays: number | null;
  milestones: string[] | null;
  goals: string[] | null;
}

export interface Highlight {
  id: string;
  text: string;
}

const PER_SECTION = 3;

function count(value: number, word: string): string {
  return `${value} ${word}${value === 1 ? "" : "s"}`;
}

export function weekHighlights(facts: RecapFacts): Highlight[] {
  const out: Highlight[] = [];
  if (facts.path && facts.path.sessions > 0) {
    const days = facts.path.days > 0 ? ` on ${count(facts.path.days, "day")}` : "";
    out.push({ id: "path", text: `Finished ${count(facts.path.sessions, "session")} on My Path${days}.` });
  }
  if (facts.gymDays && facts.gymDays > 0) {
    out.push({ id: "gym", text: `Practised in Mind Gym on ${count(facts.gymDays, "day")}.` });
  }
  (facts.milestones ?? []).slice(0, PER_SECTION).forEach((title, index) => {
    out.push({ id: `milestone-${index}`, text: `Reached a milestone: ${title}.` });
  });
  (facts.goals ?? []).slice(0, PER_SECTION).forEach((title, index) => {
    out.push({ id: `goal-${index}`, text: `Finished: ${title}.` });
  });
  return out;
}

/**
 * Adds a line to an answer. A line already there is not added twice, and nothing is added
 * if the answer would go over the length limit.
 */
export function appendLine(current: string, line: string): string {
  if (current.includes(line)) return current;
  const next = current.trim() ? `${current.trimEnd()}\n${line}` : line;
  return next.length > REVIEW_TEXT_MAX ? current : next;
}
