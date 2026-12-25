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

export const normalizeTries = (value: unknown): Try[] =>
  Array.isArray(value)
    ? (value as Partial<Try>[])
        .filter((t): t is Try => Boolean(t) && typeof t?.id === "string" && typeof t.at === "string" && typeof t.idea === "string" && typeof t.happened === "string")
        .slice(0, MAX_TRIES)
    : [];
