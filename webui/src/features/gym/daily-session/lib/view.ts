/** What the daily session page shows, worked out from the practice log and the due counts. Pure. */
import { addDays, dateKey, daysBetween, parseDateKey } from "../../../tools/tasks/lib/dates";
import { DRILL_ACTIVITIES, EXERCISES, type Activity } from "../../memory/lib/exercises";
import type { PracticeEntry } from "../../practice/lib/log";
import { checkInDue, practiceDay, sessionSteps, type SessionStep } from "../../practice/lib/session";
import { DRILLS, type DrillId } from "../../think/lib/drills";

export const HISTORY_DAYS = 14;
const STEP_MINUTES = 5;

export interface Choice {
  title: string;
  href: string;
}

export interface StationView {
  id: SessionStep["id"];
  title: string;
  /** done: trained today. clear: nothing was due, so there is nothing to do. */
  state: "done" | "clear" | "todo";
  /** One line under the title. */
  detail: string;
  /** What the person will do, shown on the current step. */
  about: string;
  start: Choice;
  /** Other ways to do the same step. */
  others: Choice[];
}

export interface DayMark {
  day: string;
  /** 0: no practice. 1: some. 2: both a memory exercise and a whole thinking set. */
  level: 0 | 1 | 2;
  today: boolean;
}

export interface SessionView {
  stations: StationView[];
  current: StationView | null;
  minutesLeft: number;
  days: DayMark[];
  daysPractised: number;
  isNew: boolean;
  checkDue: boolean;
  /** Whole days since the last check-in, or null when there has been none. */
  checkedDaysAgo: number | null;
}

/** Due counts by where they are reviewed. Null when they could not be read. */
export interface DueCounts {
  sets: number;
  questions: number;
}

const items = (count: number) => `${count} ${count === 1 ? "item" : "items"}`;

/** The typed memory exercise practised longest ago; one never tried comes first. */
export function pickMemory(log: readonly PracticeEntry[]): Activity {
  const lastAt = (activity: string) => log.reduce((latest, entry) => (entry.kind === "memory" && entry.activity === activity && entry.at > latest ? entry.at : latest), "");
  return DRILL_ACTIVITIES.reduce((best, activity) => (lastAt(activity) < lastAt(best) ? activity : best));
}

function score(entries: readonly PracticeEntry[]): { correct: number; total: number } {
  return entries.reduce((sum, entry) => ({ correct: sum.correct + entry.correct, total: sum.total + entry.total }), { correct: 0, total: 0 });
}

function reviewStation(step: SessionStep, due: DueCounts | null): StationView {
  const sets = { title: "Revision sets", href: "/remember/memory-revision" };
  const questions = { title: "Memory questions", href: "/remember/memory-questions" };
  // Start where there is something to review.
  const questionsOnly = due !== null && due.sets === 0 && due.questions > 0;
  const both = due !== null && due.sets > 0 && due.questions > 0;
  const count = due === null ? null : due.sets + due.questions;
  return {
    id: "review",
    title: step.title,
    state: count === 0 ? "clear" : "todo",
    detail: count === null ? "The due count could not be loaded." : count === 0 ? "Nothing is due." : `${items(count)} due.`,
    about: both
      ? `${items(due.sets)} in revision sets, ${due.questions} in memory questions.`
      : "Recall what you saved earlier, just before you would forget it.",
    start: questionsOnly ? questions : sets,
    others: both ? [questions] : [],
  };
}

export function buildSession(log: readonly PracticeEntry[], due: DueCounts | null, now: Date): SessionView {
  const today = dateKey(now);
  const [review, memory, think] = sessionSteps(log, due === null ? null : due.sets + due.questions, today);
  const todays = log.filter((entry) => practiceDay(entry) === today);

  const picked = pickMemory(log);
  const recalled = score(todays.filter((entry) => entry.kind === "memory"));
  const answered = score(todays.filter((entry) => entry.kind === "think"));
  const drill = (id: DrillId): Choice => ({ title: DRILLS[id].title, href: DRILLS[id].href });

  const stations: StationView[] = [
    reviewStation(review, due),
    {
      id: "memory",
      title: memory.title,
      state: memory.done ? "done" : "todo",
      detail: !memory.done
        ? `${EXERCISES[picked].title}. About ${STEP_MINUTES} minutes.`
        : recalled.total > 0
          ? `Done. You recalled ${recalled.correct} of ${recalled.total} today.`
          : "Done today.",
      about: EXERCISES[picked].blurb,
      start: { title: EXERCISES[picked].title, href: EXERCISES[picked].href },
      others: (Object.keys(EXERCISES) as Activity[]).filter((id) => id !== picked).map((id) => ({ title: EXERCISES[id].title, href: EXERCISES[id].href })),
    },
    {
      id: "think",
      title: think.title,
      state: think.done ? "done" : "todo",
      detail: !think.done
        ? `${DRILLS.daily.title}. About ${STEP_MINUTES} minutes.`
        : answered.total > 0
          ? `Done. ${answered.correct} of ${answered.total} thinking answers right today.`
          : "Done today.",
      about: `${DRILLS.daily.blurb} Finish the whole set to tick this off.`,
      start: drill("daily"),
      others: (Object.keys(DRILLS) as DrillId[]).filter((id) => id !== "daily").map(drill),
    },
  ];

  const levels = new Map<string, { memory: boolean; set: boolean }>();
  for (const entry of log) {
    const day = practiceDay(entry);
    const mark = levels.get(day) ?? { memory: false, set: false };
    mark.memory ||= entry.kind === "memory";
    mark.set ||= entry.kind === "think" && entry.activity.startsWith("set:");
    levels.set(day, mark);
  }
  const days: DayMark[] = Array.from({ length: HISTORY_DAYS }, (_, index) => {
    const day = dateKey(addDays(parseDateKey(today), index - (HISTORY_DAYS - 1)));
    const mark = levels.get(day);
    return { day, level: !mark ? 0 : mark.memory && mark.set ? 2 : 1, today: day === today };
  });

  const lastCheck = log.reduce<PracticeEntry | null>((latest, entry) => (entry.kind === "check" ? entry : latest), null);
  const open = stations.filter((station) => station.state === "todo");

  return {
    stations,
    current: open[0] ?? null,
    minutesLeft: open.length * STEP_MINUTES,
    days,
    daysPractised: days.filter((mark) => mark.level > 0).length,
    isNew: log.length === 0,
    checkDue: checkInDue(log, now),
    checkedDaysAgo: lastCheck ? Math.max(0, daysBetween(practiceDay(lastCheck), today)) : null,
  };
}
