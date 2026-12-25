/** A reminder's schedule in one line. */
import type { Reminder } from "@/features/tools/reminders/types";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function describeRepeat(
  item: Pick<Reminder, "every" | "unit" | "windowStart" | "windowEnd" | "weekdays">,
): string {
  const days = item.weekdays.length === 7 ? "every day" : item.weekdays.map((day) => DAYS[day]).join(" ");
  const window = item.windowStart === item.windowEnd ? "all day" : `${item.windowStart}-${item.windowEnd}`;
  return `every ${item.every} ${item.unit}, ${window}, ${days}`;
}
