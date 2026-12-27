/** Pure rules for the daily brain session and for counting practice days. */
import { dateKey } from "../../../tools/tasks/lib/dates";
import type { PracticeEntry } from "./log";

export const CHECK_EVERY_DAYS = 30;
const DAY_MS = 86_400_000;

export const practiceDay = (entry: { at: string }) => dateKey(new Date(entry.at));

export interface SessionStep {
  id: "review" | "memory" | "think";
  title: string;
  detail: string;
  href: string;
  done: boolean;
}

/** The three steps, in order. `dueReviews` is null when it could not be read. */
export function sessionSteps(log: readonly PracticeEntry[], dueReviews: number | null, today: string): SessionStep[] {
  const didToday = (kind: PracticeEntry["kind"]) => log.some((entry) => entry.kind === kind && practiceDay(entry) === today);
  return [
    {
      id: "review",
      title: "Review what is due",
      detail:
        dueReviews === null
          ? "The due count could not be loaded."
          : dueReviews === 0
            ? "Nothing is due."
            : `${dueReviews} ${dueReviews === 1 ? "item" : "items"} due.`,
      href: "/remember/memory-revision",
      done: dueReviews === 0,
    },
    { id: "memory", title: "One memory exercise", detail: "About 5 minutes.", href: "/remember/memory", done: didToday("memory") },
    // A whole set, not just one answered question.
    { id: "think", title: "One thinking drill", detail: "About 5 minutes.", href: "/think/daily", done: log.some((entry) => entry.kind === "think" && entry.activity.startsWith("set:") && practiceDay(entry) === today) },
  ];
}

/** True when there has been no check-in in the last CHECK_EVERY_DAYS days. */
export function checkInDue(log: readonly PracticeEntry[], now: Date): boolean {
  return !log.some((entry) => entry.kind === "check" && now.getTime() - Date.parse(entry.at) < CHECK_EVERY_DAYS * DAY_MS);
}
