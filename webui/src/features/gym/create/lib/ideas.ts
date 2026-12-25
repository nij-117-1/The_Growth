/** Pure rules for an Idea Gym round. No I/O. */
import { LIMITS } from "../../types";

export const MAX_IDEAS = 100;
export const MAX_IDEA_LENGTH = 200;
export const TIMER_MINUTES = [1, 3, 5, 0] as const;

export interface Round {
  step: "setup" | "list" | "pick";
  topic: string;
  minutes: number;
  /** Epoch ms when the timer ends. 0 means no timer. */
  endsAt: number;
  ideas: string[];
  best: string;
  improved: string;
}

export const emptyRound: Round = { step: "setup", topic: "", minutes: 3, endsAt: 0, ideas: [], best: "", improved: "" };

/** Reads a stored draft. Anything unexpected falls back to a safe value. */
export function parseRound(raw: string): Round {
  let value: Partial<Record<keyof Round, unknown>>;
  try {
    value = JSON.parse(raw) ?? {};
  } catch {
    return emptyRound;
  }
  const text = (item: unknown, max: number) => (typeof item === "string" ? item.slice(0, max) : "");
  const ideas = Array.isArray(value.ideas)
    ? value.ideas.filter((item): item is string => typeof item === "string").slice(0, MAX_IDEAS)
    : [];
  return {
    step: value.step === "list" || value.step === "pick" ? value.step : "setup",
    topic: text(value.topic, LIMITS.prompt),
    minutes: TIMER_MINUTES.find((minutes) => minutes === value.minutes) ?? emptyRound.minutes,
    endsAt: typeof value.endsAt === "number" ? value.endsAt : 0,
    ideas,
    best: text(value.best, MAX_IDEA_LENGTH),
    improved: text(value.improved, LIMITS.response),
  };
}

/** Adds an idea, newest first. Blank and repeated ideas are ignored. */
export function addIdea(ideas: string[], next: string): string[] {
  const idea = next.trim().slice(0, MAX_IDEA_LENGTH);
  if (!idea || ideas.length >= MAX_IDEAS) return ideas;
  if (ideas.some((item) => item.toLowerCase() === idea.toLowerCase())) return ideas;
  return [idea, ...ideas];
}

/** The text that gets saved. The chosen idea comes first so a length cut never loses it. */
export function formatRound(round: Pick<Round, "ideas" | "best" | "improved">): string {
  const parts = [`Best idea: ${round.best}`];
  if (round.improved.trim()) parts.push(`Made better: ${round.improved.trim()}`);
  parts.push(`All ideas (${round.ideas.length}):\n${[...round.ideas].reverse().map((idea) => `- ${idea}`).join("\n")}`);
  return parts.join("\n\n").slice(0, LIMITS.response);
}

export function formatTime(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
