/** A memory palace: a named route of places. Pure rules. */
export const MIN_PLACES = 3;
export const MAX_PLACES = 20;
export const MAX_PALACES = 20;
export const MAX_TEXT = 60;

/** The result of the last walk on this palace. Optional: palaces saved before it existed have none. */
export interface PalaceLast {
  correct: number;
  total: number;
}

export interface Palace {
  id: string;
  name: string;
  places: string[];
  last?: PalaceLast;
}

/** A starter route to try in one tap. Shown on the empty page, never saved by itself. */
export const EXAMPLE_PALACE = {
  name: "My flat",
  places: ["Front door", "Shoe rack", "Sofa", "Kitchen sink", "Bed"],
} as const;

/** One place per line, blank lines ignored. */
export const parsePlaces = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean);

/** A plain message when the palace cannot be saved, otherwise null. */
export function palaceProblem(name: string, places: readonly string[]): string | null {
  if (!name.trim()) return "Give your palace a name.";
  if (name.trim().length > MAX_TEXT) return `Keep the name under ${MAX_TEXT} characters.`;
  if (places.length < MIN_PLACES) return `Add at least ${MIN_PLACES} places, one per line.`;
  if (places.length > MAX_PLACES) return `Use at most ${MAX_PLACES} places.`;
  if (places.some((place) => place.length > MAX_TEXT)) return `Keep each place under ${MAX_TEXT} characters.`;
  return null;
}

/** What the form says under the places box, so the person knows how close the route is to valid. */
export function routeHint(places: readonly string[]): string {
  const count = places.length;
  if (count === 0) return `Add at least ${MIN_PLACES} places, in the order you walk them.`;
  if (count < MIN_PLACES) return `${count} so far. Add ${MIN_PLACES - count} more to save.`;
  if (count > MAX_PLACES) return `${count} places. Remove ${count - MAX_PLACES} to save.`;
  return `${count} places. Ready to save.`;
}

/** A plain line for a palace's last walk, or that it has not been walked. */
export function lastLine(last: PalaceLast | undefined): string {
  return last ? `Last walk: ${last.correct} of ${last.total} in the right place` : "Not walked yet";
}

/** Same stops in the same order. A rename keeps the palace's last result; a new route does not. */
export function sameRoute(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((place, i) => place === b[i]);
}

function parseLast(value: unknown): PalaceLast | null {
  if (!value || typeof value !== "object") return null;
  const { correct, total } = value as Record<string, unknown>;
  if (!Number.isInteger(correct) || !Number.isInteger(total)) return null;
  const c = correct as number, t = total as number;
  if (t < 1 || t > MAX_PLACES || c < 0 || c > t) return null;
  return { correct: c, total: t };
}

export function normalizePalaces(value: unknown): Palace[] {
  if (!Array.isArray(value)) return [];
  const palaces: Palace[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const { id, name, places, last } = item as Record<string, unknown>;
    if (typeof id !== "string" || typeof name !== "string" || !Array.isArray(places)) continue;
    const list = places.filter((place): place is string => typeof place === "string");
    if (palaceProblem(name, list)) continue;
    const parsed = parseLast(last);
    palaces.push(parsed ? { id, name, places: list, last: parsed } : { id, name, places: list });
  }
  return palaces.slice(0, MAX_PALACES);
}
