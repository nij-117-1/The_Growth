// src/features/tools/counters/lib/counters.ts
/** Counter rules and safe reading of stored counters and countdowns. */
import type { Countdown, Counter, CounterPeriod, TimerState, TimerStatus } from "../types";
import { KEY_PATTERN, MAX_MET, PERIODS } from "./periods";

/** Per-user storage namespace (see user-data-store). */
export const COUNTERS_NAMESPACE = "tools-counters";
export const NAME_MAX = 80;
export const MAX_ITEMS = 50;
export const MAX_TARGET = 100000;

export interface CounterData {
  counters: Counter[];
  countdowns: Countdown[];
  /** Saved timer state per countdown id, so a running countdown survives a page reload. */
  timers: Record<string, TimerState>;
}

const TIMER_STATUSES: TimerStatus[] = ["idle", "running", "paused", "done"];

function normalizeTimers(value: unknown, validIds: Set<string>): Record<string, TimerState> {
  const timers: Record<string, TimerState> = {};
  if (typeof value !== "object" || value === null || Array.isArray(value)) return timers;
  for (const [id, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!validIds.has(id) || typeof raw !== "object" || raw === null) continue;
    const timer = raw as Partial<TimerState>;
    if (!TIMER_STATUSES.includes(timer.status as TimerStatus)) continue;
    if (typeof timer.remainingMs !== "number" || !Number.isFinite(timer.remainingMs) || timer.remainingMs < 0) continue;
    const endsAt = typeof timer.endsAt === "number" && Number.isFinite(timer.endsAt) ? timer.endsAt : null;
    timers[id] = { status: timer.status as TimerStatus, remainingMs: timer.remainingMs, endsAt };
  }
  return timers;
}

export function parseTarget(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const target = Number(trimmed);
  if (target < 1 || target > MAX_TARGET) return null;
  return target;
}

export function adjustCount(count: number, delta: number): number {
  return Math.max(0, count + delta);
}

export function progressOf(count: number, target: number): number {
  return Math.min(1, count / target);
}

/** Period fields of a stored counter. Older counters have none, so they become plain running totals. */
function periodFieldsOf(candidate: Partial<Counter>): Pick<Counter, "period" | "periodKey" | "met"> {
  const period = PERIODS.includes(candidate.period as CounterPeriod) ? (candidate.period as CounterPeriod) : "none";
  if (period === "none") return { period, periodKey: null, met: [] };
  const periodKey = typeof candidate.periodKey === "string" && KEY_PATTERN.test(candidate.periodKey) ? candidate.periodKey : null;
  const met = Array.isArray(candidate.met)
    ? [...new Set(candidate.met.filter((key): key is string => typeof key === "string" && KEY_PATTERN.test(key)))].sort().slice(-MAX_MET)
    : [];
  return { period, periodKey, met };
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Reads stored or submitted data, dropping anything malformed. Used on the server before every save. */
export function normalizeCounterData(raw: unknown): CounterData {
  const record = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const createdFallback = new Date(0).toISOString();

  const counters = Array.isArray(record.counters)
    ? record.counters
        .flatMap((item): Counter[] => {
          if (typeof item !== "object" || item === null) return [];
          const candidate = item as Partial<Counter>;
          const name = textOf(candidate.name).slice(0, NAME_MAX);
          if (typeof candidate.id !== "string" || !name) return [];
          const target =
            typeof candidate.target === "number" && Number.isInteger(candidate.target) && candidate.target >= 1 && candidate.target <= MAX_TARGET
              ? candidate.target
              : null;
          if (target === null) return [];
          const count =
            typeof candidate.count === "number" && Number.isInteger(candidate.count) && candidate.count >= 0 ? candidate.count : 0;
          return [
            {
              id: candidate.id,
              name,
              target,
              count,
              createdAt: typeof candidate.createdAt === "string" ? candidate.createdAt : createdFallback,
              ...periodFieldsOf(candidate),
            },
          ];
        })
        .slice(0, MAX_ITEMS)
    : [];

  const countdowns = Array.isArray(record.countdowns)
    ? record.countdowns
        .flatMap((item): Countdown[] => {
          if (typeof item !== "object" || item === null) return [];
          const candidate = item as Partial<Countdown>;
          const name = textOf(candidate.name).slice(0, NAME_MAX);
          if (typeof candidate.id !== "string" || !name) return [];
          const durationSec =
            typeof candidate.durationSec === "number" && Number.isInteger(candidate.durationSec) && candidate.durationSec > 0
              ? candidate.durationSec
              : null;
          if (durationSec === null) return [];
          return [
            {
              id: candidate.id,
              name,
              durationSec,
              createdAt: typeof candidate.createdAt === "string" ? candidate.createdAt : createdFallback,
            },
          ];
        })
        .slice(0, MAX_ITEMS)
    : [];

  const ids = new Set(countdowns.map((countdown) => countdown.id));
  return { counters, countdowns, timers: normalizeTimers(record.timers, ids) };
}
