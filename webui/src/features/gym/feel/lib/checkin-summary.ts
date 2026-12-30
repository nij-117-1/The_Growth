/** Pure rules for the check-in history: a short summary and the values for "same as last time". No I/O. */
import { FAMILIES, type CheckIn } from "../types";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface CheckInSummary {
  /** Check-ins saved in total. */
  total: number;
  /** Check-ins dated within the seven days up to `asOf`. */
  thisWeek: number;
  /** The feeling family chosen most often (its label), or null when there are none. */
  mostOften: string | null;
}

/** `asOf` is an ISO time read on the server, so that render stays the same on server and client. */
export function summariseCheckIns(list: CheckIn[], asOf: string): CheckInSummary {
  const now = Date.parse(asOf);
  const weekStart = now - WEEK_MS;
  const thisWeek = list.filter((item) => {
    const at = Date.parse(item.createdAt);
    return at > weekStart && at <= now;
  }).length;

  const counts = new Map<string, number>();
  for (const item of list) counts.set(item.family, (counts.get(item.family) ?? 0) + 1);
  let top: string | null = null;
  let topCount = 0;
  for (const group of FAMILIES) {
    const count = counts.get(group.id) ?? 0;
    if (count > topCount) {
      top = group.label;
      topCount = count;
    }
  }
  return { total: list.length, thisWeek, mostOften: top };
}

export interface CheckInPrefill {
  family: CheckIn["family"];
  feeling: string;
  intensity: number;
  trigger: string;
  need: string;
}

/** The form values for "same as last time": the feeling and its strength, but not the situation, which is new each time. */
export function repeatCheckIn(entry: Pick<CheckIn, "family" | "feeling" | "intensity">): CheckInPrefill {
  return { family: entry.family, feeling: entry.feeling, intensity: entry.intensity, trigger: "", need: "" };
}
