// src/features/tools/daily-schedule/lib/views.ts
/** The Daily Schedule views as addresses (?view=), so the Tasks sidebar can link to each one. Client-safe. */
import type { HabitView } from "../types";

export const HABIT_VIEWS: HabitView[] = ["today", "week", "insights", "manage"];

export const HABIT_VIEW_LABELS: Record<HabitView, string> = {
  today: "Today",
  week: "Week",
  insights: "Dashboard",
  manage: "Manage",
};

/** No view, or one we do not know, is Today, so the bare address is the default. */
export function parseHabitView(value: string | null): HabitView {
  return HABIT_VIEWS.find((view) => view === value) ?? "today";
}

export function habitViewHref(view: HabitView): string {
  return view === "today" ? "/tasks/daily-schedule" : `/tasks/daily-schedule?view=${view}`;
}
