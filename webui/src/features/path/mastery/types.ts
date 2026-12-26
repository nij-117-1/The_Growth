/** Mastery: proving topic by topic that you know a field. Client-safe. */

/** Proof levels in order. A topic's `level` is how many of them have been passed. */
export const PROOF_LEVELS = [
  { name: "Recall", means: "say the key facts from memory", turns: 1 },
  { name: "Explain", means: "explain why it works in your own words", turns: 2 },
  { name: "Apply", means: "use it on a case you have not seen", turns: 2 },
  { name: "Defend", means: "hold your position against strong objections, traps and half-truths", turns: 3 },
  { name: "Teach", means: "teach a confused beginner and correct their mistake kindly", turns: 3 },
] as const;
export const MAX_LEVEL = PROOF_LEVELS.length;

export const CONFIDENCE = ["guess", "fairly", "sure"] as const;
export type Confidence = (typeof CONFIDENCE)[number];
export const CONFIDENCE_LABELS: Record<Confidence, string> = { guess: "Guessing", fairly: "Fairly sure", sure: "Certain" };

export const VERDICTS = ["pass", "partial", "fail"] as const;
export type Verdict = (typeof VERDICTS)[number];
export const VERDICT_LABELS: Record<Verdict, string> = { pass: "Passed", partial: "Partly there", fail: "Not yet" };

export const LIMITS = {
  fields: 10,
  topics: 60,
  sources: 8,
  misses: 200,
  name: 80,
  title: 140,
  sourceText: 8000,
  answer: 2000,
  text: 1500,
} as const;

export interface Topic {
  id: string;
  title: string;
  level: number;
  /** Day (YYYY-MM-DD) of the first pass at the next level. A pass on a later day earns it. */
  pendingDay: string | null;
  lastPassed: string | null;
  lastExamined: string | null;
}

export interface Source {
  id: string;
  title: string;
  text: string;
}

/** One thing the person got wrong. It stays open until a later exam shows it is fixed. */
export interface Miss {
  id: string;
  topicId: string;
  wrong: string;
  right: string;
  /** The person said they were certain. */
  sure: boolean;
  day: string;
  fixedDay: string | null;
}

export interface Exam {
  id: string;
  topicId: string;
  /** 1 to MAX_LEVEL. */
  level: number;
  /** A check of a level already earned. */
  recheck: boolean;
  /** Questions asked and answers given. The last one has no answer yet. */
  turns: { question: string; answer: string }[];
}

export interface ExamResult {
  examId: string;
  topicId: string;
  level: number;
  verdict: Verdict;
  confidence: Confidence;
  wentWell: string;
  gaps: string;
  modelAnswer: string;
  /** Set only when the quote was found word for word in a saved source. */
  source: { title: string; quote: string } | null;
  note: string;
  /** What to restore if the person disputes the verdict. */
  before: Topic;
  missIds: string[];
  fixedIds: string[];
  disputed: boolean;
}

/** The three people in the Hostile room. All are played by the AI. */
export const CAST = {
  sceptic: { name: "The sceptic", about: "doubts everything and pushes for proof", rate: 1 },
  bluffer: { name: "The confident one", about: "sounds certain, and is not always right", rate: 1.15 },
  beginner: { name: "The beginner", about: "is confused and needs it made simple", rate: 0.9 },
} as const;
export type CastId = keyof typeof CAST;

/** Who speaks, in order. */
export const ROOM_ORDER: readonly CastId[] = ["sceptic", "bluffer", "beginner", "sceptic", "bluffer", "beginner"];

/** What the confident one claimed. Never sent to the browser while the room is open. */
export interface Claim {
  claim: string;
  isTrue: boolean;
  truth: string;
}

export interface RoomTurn {
  who: CastId;
  text: string;
  answer: string;
  claim?: Claim;
}

export interface Room {
  id: string;
  topicId: string;
  /** The turn where the confident one says something false. Removed before it reaches the browser. */
  trap?: number;
  turns: RoomTurn[];
}

export const OUTCOMES = ["held", "shaky", "lost"] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const OUTCOME_LABELS: Record<Outcome, string> = { held: "You held up", shaky: "Shaky", lost: "You lost this one" };

export interface RoomReport {
  roomId: string;
  topicId: string;
  people: { who: CastId; outcome: Outcome; note: string }[];
  manner: string;
  next: string;
  claims: Claim[];
  missIds: string[];
  disputed: boolean;
}

export interface Field {
  id: string;
  name: string;
  topics: Topic[];
  sources: Source[];
  misses: Miss[];
  exam: Exam | null;
  last: ExamResult | null;
  room: Room | null;
  report: RoomReport | null;
}

export interface MasteryDoc {
  activeId: string;
  fields: Field[];
}

export type MasteryResponse = { ok: true; doc: MasteryDoc } | { ok: false; error: string };
