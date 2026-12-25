/** A memory palace: a named route of places. Pure rules. */
export const MIN_PLACES = 3;
export const MAX_PLACES = 20;
export const MAX_PALACES = 20;
export const MAX_TEXT = 60;

export interface Palace {
  id: string;
  name: string;
  places: string[];
}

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

export function normalizePalaces(value: unknown): Palace[] {
  if (!Array.isArray(value)) return [];
  const palaces: Palace[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const { id, name, places } = item as Record<string, unknown>;
    if (typeof id !== "string" || typeof name !== "string" || !Array.isArray(places)) continue;
    const list = places.filter((place): place is string => typeof place === "string");
    if (palaceProblem(name, list)) continue;
    palaces.push({ id, name, places: list });
  }
  return palaces.slice(0, MAX_PALACES);
}
