/** Picks today's session. Pure and deterministic, so the page works without AI. */
import { addDays, dateKey, daysBetween, parseDateKey } from "../../../tools/tasks/lib/dates";
import { readiness, type Readiness } from "../../lib/readiness";
import type { Checkpoint, DayLog, PackId } from "../../types";
import { MINUTE_CHOICES, type DoneEntry, type Minutes, type SavedSteps } from "../types";
import { PACK_SESSIONS, REST_SESSIONS, TOPIC_TOOLS, type Block, type Phase, type Tool } from "./content";

export function nextCheckpoint(stage: { checkpoints: Checkpoint[] } | null): Checkpoint | null {
  return stage?.checkpoints.find((item) => !item.done) ?? null;
}

const PHASES: Phase[] = ["learn", "practise", "check"];

/** Learn, then practise, then test: moves on by one for each earlier day spent on this checkpoint. */
export function phaseFor(done: DoneEntry[], checkpointId: string, today: string): Phase {
  const days = new Set(done.filter((item) => item.checkpointId === checkpointId && item.date < today).map((item) => item.date));
  return PHASES[days.size % PHASES.length];
}

export function defaultMinutes(hoursPerWeek: number | null): Minutes {
  if (!hoursPerWeek) return 40;
  const perDay = (hoursPerWeek * 60) / 5;
  return perDay < 30 ? 20 : perDay < 50 ? 40 : 60;
}

export interface Body {
  level: Readiness;
  /** Plain reasons for an easy or rest day. */
  reasons: string[];
  pain: boolean;
}

/** Uses the newest body log from today or yesterday. Older logs say nothing about today. */
export function bodyToday(logs: DayLog[], today: string): Body {
  const log = logs
    .filter((item) => typeof item?.date === "string" && item.date <= today && daysBetween(item.date, today) <= 1)
    // A workout's minutes alone say nothing about the body, so they must not hide yesterday's check-in.
    .filter((item) => item.pain || [item.sleepHours, item.soreness, item.energy, item.stress].some((value) => value != null))
    .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
  const reasons = log
    ? [
        log.pain && "you noted pain",
        log.sleepHours !== null && log.sleepHours < 6 && "you slept less than 6 hours",
        log.soreness !== null && log.soreness >= 4 && "you are very sore",
        log.energy !== null && log.energy <= 2 && "your energy is low",
        log.stress !== null && log.stress >= 4 && "your stress is high",
      ].filter((item): item is string => Boolean(item))
    : [];
  return { level: readiness(log), reasons, pain: Boolean(log?.pain) };
}

export interface Session {
  name: string;
  minutes: number;
  blocks: (Block & { minutes: number })[];
  tool: Tool;
}

export function buildSession(input: {
  pack: PackId;
  phase: Phase;
  topic: string;
  minutes: Minutes;
  level: Readiness;
}): Session {
  const { pack, phase, topic, level } = input;
  const minutes = level === "rest" ? MINUTE_CHOICES[0] : level === "easy" ? Math.min(input.minutes, 30) : input.minutes;
  const content = level === "rest" ? REST_SESSIONS[pack] : PACK_SESSIONS[pack][phase];
  const match = level !== "rest" && phase === "practise" ? TOPIC_TOOLS.find((item) => item.words.test(topic)) : undefined;
  const warmUp = minutes >= 40 ? 10 : 5;
  const wrapUp = minutes >= 60 ? 10 : 5;
  return {
    name: level === "easy" ? `Lighter ${content.name.toLowerCase()}` : content.name,
    minutes,
    blocks: [
      { ...content.warmUp, minutes: warmUp },
      { ...content.main, minutes: minutes - warmUp - wrapUp },
      { ...content.wrapUp, minutes: wrapUp },
    ],
    tool: match?.tool ?? content.tool,
  };
}

export function sessionKey(today: string, checkpointId: string, session: Session): string {
  return [today, checkpointId, session.name, session.minutes].join("|");
}

export interface WeekDay {
  date: string;
  letter: string;
  name: string;
  trained: boolean;
  isToday: boolean;
}

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Monday to Sunday of the week holding `today`. */
export function weekOf(done: DoneEntry[], today: string): WeekDay[] {
  const date = parseDateKey(today);
  const monday = addDays(date, -((date.getDay() + 6) % 7));
  const trained = new Set(done.map((item) => item.date));
  return DAY_NAMES.map((name, index) => {
    const key = dateKey(addDays(monday, index));
    return { date: key, letter: name[0], name, trained: trained.has(key), isToday: key === today };
  });
}

/** Keeps only well-formed records. */
export function normalizeTodayDoc(stored: unknown) {
  const raw = (stored ?? {}) as { done?: unknown; detail?: unknown };
  const done = (Array.isArray(raw.done) ? raw.done : []).filter(
    (item): item is DoneEntry =>
      typeof item?.date === "string" && typeof item.checkpointId === "string" && typeof item.pathId === "string",
  );
  const detail = raw.detail as { key?: unknown; steps?: unknown } | null | undefined;
  return {
    done,
    detail: typeof detail?.key === "string" && Array.isArray(detail.steps) ? (detail as SavedSteps) : null,
  };
}
