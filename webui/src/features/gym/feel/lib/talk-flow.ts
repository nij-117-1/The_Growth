/** Pure rules for the Everyday Conversations screen: when it can start, what is missing, and turn progress. */

/** The first message can be sent once the scene and the opening words both have text. */
export function canStart(situation: string, opening: string): boolean {
  return situation.trim().length > 0 && opening.trim().length > 0;
}

/** Plain words for what is still missing before a conversation can start, or "" when nothing is. */
export function startHint(situation: string, opening: string): string {
  const missing = [situation.trim() ? "" : "what it is about", opening.trim() ? "" : "your opening words"].filter(Boolean);
  return missing.length > 0 ? `To start, add ${missing.join(" and ")}.` : "";
}

/** Turns the writer has used out of the limit, clamped so the bar never overflows. */
export function turnProgress(turns: number, limit: number): { done: number; limit: number; full: boolean } {
  const done = Math.min(Math.max(Math.floor(turns), 0), limit);
  return { done, limit, full: done >= limit };
}
