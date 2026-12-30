/** Ideas being tried in real life. Pure. */
export const MAX_TRIES = 50;
export const MAX_TRY = 300;
export const MAX_HAPPENED = 1000;

export interface Try {
  id: string;
  at: string;
  idea: string;
  /** Empty until the person says what happened. */
  happened: string;
}

/** Starting ideas for an empty list: the person can tap one to fill the box. */
export const EXAMPLE_TRIES = [
  "Cook the soup idea for one person",
  "Ask three neighbours which bench they would use",
  "Make a two-minute sketch of the jar idea",
];

/** Ideas still waiting for a result come first. Each group keeps its order (newest first). */
export function splitTries(list: Try[]): { waiting: Try[]; done: Try[] } {
  return {
    waiting: list.filter((t) => t.happened.trim() === ""),
    done: list.filter((t) => t.happened.trim() !== ""),
  };
}

export const normalizeTries = (value: unknown): Try[] =>
  Array.isArray(value)
    ? (value as Partial<Try>[])
        .filter((t): t is Try => Boolean(t) && typeof t?.id === "string" && typeof t.at === "string" && typeof t.idea === "string" && typeof t.happened === "string")
        .slice(0, MAX_TRIES)
    : [];
