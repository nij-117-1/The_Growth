/** Picks the drill a studio shows for one calendar day. Pure: the day is a YYYY-MM-DD key. */

const DAY_MS = 24 * 60 * 60 * 1000;
const KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * The same drill for the whole day, then the next one tomorrow. An unreadable day uses the first drill,
 * so the page never shows nothing. Returns null only when there are no drills.
 */
export function drillForDay(drills: readonly string[], day: string): string | null {
  if (drills.length === 0) return null;
  const match = KEY.exec(day);
  if (!match) return drills[0];
  const index = Math.floor(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / DAY_MS);
  if (!Number.isFinite(index)) return drills[0];
  return drills[((index % drills.length) + drills.length) % drills.length];
}
