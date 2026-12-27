/** What the learner chose for one skill's coach, and the check-ins against the skill's goal. Client-safe and pure. */
export const COACH_NAME_MAX = 60;
export const COACH_FOCUS_MAX = 600;
export const COACH_STYLE_MAX = 300;
export const PROGRESS_NOTE_MAX = 400;
const KEPT_CHECK_INS = 20;

export interface GoalCheckIn {
  /** 0 to 100: an estimate of how far along the goal is. */
  percent: number;
  /** What is still left to do. */
  note: string;
  /** The goal it was made against. A changed goal makes the check-in out of date. */
  goal: string;
  by: "you" | "coach";
  at: string;
}

export interface CoachSettings {
  /** Empty uses "<skill> Coach". */
  name: string;
  focus: string;
  style: string;
  /** Oldest first. */
  checkIns: GoalCheckIn[];
  /** When name, focus or style last changed, so a running coach is rebuilt. */
  updatedAt: string;
}

export const EMPTY_COACH_SETTINGS: CoachSettings = { name: "", focus: "", style: "", checkIns: [], updatedAt: "" };

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const percentOf = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : null);

export function normalizeCoachSettings(raw: unknown): CoachSettings {
  const value = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const checkIns = (Array.isArray(value.checkIns) ? value.checkIns : []).flatMap((item): GoalCheckIn[] => {
    const entry = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const percent = percentOf(entry.percent);
    if (percent === null) return [];
    return [{ percent, note: text(entry.note, PROGRESS_NOTE_MAX), goal: text(entry.goal, 1000), by: entry.by === "coach" ? "coach" : "you", at: text(entry.at, 40) }];
  });
  return {
    name: text(value.name, COACH_NAME_MAX),
    focus: text(value.focus, COACH_FOCUS_MAX),
    style: text(value.style, COACH_STYLE_MAX),
    checkIns: checkIns.slice(-KEPT_CHECK_INS),
    updatedAt: text(value.updatedAt, 40),
  };
}

export function addCheckIn(settings: CoachSettings, checkIn: GoalCheckIn): CoachSettings {
  return normalizeCoachSettings({ ...settings, checkIns: [...settings.checkIns, checkIn] });
}

/** The latest check-in for this goal, and how much it moved since the one before. Null when there is none. */
export function goalProgress(settings: CoachSettings, goal: string): (GoalCheckIn & { change: number | null }) | null {
  const mine = settings.checkIns.filter((item) => item.goal === goal.trim());
  const latest = mine.at(-1);
  if (!latest) return null;
  const before = mine.at(-2);
  return { ...latest, change: before ? latest.percent - before.percent : null };
}
