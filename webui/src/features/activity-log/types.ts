/** The activity log: what a person completed. Client-safe. */

export const AREAS = ["mind", "knowledge", "craft", "language", "discipline", "body", "people", "life"] as const;
export type Area = (typeof AREAS)[number];

export const AREA_LABELS: Record<Area, string> = {
  mind: "Mind",
  knowledge: "Knowledge",
  craft: "Craft",
  language: "Language",
  discipline: "Discipline",
  body: "Body and safety",
  people: "People",
  life: "Life and work",
};

/** Every app that may write to the log. To connect a new app, add it here first (see README.md). */
export const SOURCE_LABELS = {
  tasks: "Tasks",
  habits: "Habits",
  path: "My Path",
  gym: "Mind Gym",
  learning: "Learning",
  practice: "Practice",
  linguistic: "Linguistic",
  skills: "My Skills",
  tools: "Tools",
} as const;
export type SourceId = keyof typeof SOURCE_LABELS;

/** How sure we are the work happened: a scored result, a finished session, or the person's own tick. */
export const PROOFS = ["measured", "session", "self"] as const;
export type Proof = (typeof PROOFS)[number];

export interface ActivityEntry {
  /** Stable per real-world completion, such as "habit:<id>:<day>". The same key is counted once. */
  key: string;
  /** YYYY-MM-DD */
  day: string;
  /** ISO time, or null when the source only knows the day. */
  at: string | null;
  source: SourceId;
  area: Area;
  proof: Proof;
  /** Short neutral name, such as "Memory round". Never text the person wrote. */
  label: string;
  /** The skill (master subject) that was active when this happened. Missing on older entries. */
  masterSubjectId?: string | null;
  minutes?: number;
  correct?: number;
  total?: number;
  /** Fixed before the work starts: 1 Easy, 2 Normal, 3 Hard, 4 Expert. Only practice with a score sets it. */
  difficulty?: Difficulty;
  /**
   * Credited result in percent, 0 to 100. For one task: 100 when solved, else 0.
   * For a set: already includes the help rules (see practice-xp.ts), so the help fields are not applied again.
   */
  result?: number;
  /** Hints used on the counted attempt (one task only). */
  hints?: number;
  /** Extra tries on the counted attempt (one task only). */
  retries?: number;
  /** The answer was shown: "after-try" after a real attempt, "without-try" before one. */
  shown?: ShownMode;
}

export const DIFFICULTIES = [1, 2, 3, 4] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const SHOWN_MODES = ["after-try", "without-try"] as const;
export type ShownMode = (typeof SHOWN_MODES)[number];

export const ACTIVITY_VIEWS = ["classic", "quest"] as const;
export type ActivityView = (typeof ACTIVITY_VIEWS)[number];

/** `system` is the game rules (the Quest view). `ui` is the game-like look, used only while `system` is on. */
export interface QuestSettings {
  system: boolean;
  ui: boolean;
}
