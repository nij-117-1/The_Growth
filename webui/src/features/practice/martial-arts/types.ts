/**
 * Client-safe types and limits for the solo martial arts coach. No server imports.
 * The learner trains alone with the AI: there is no human coach, partner or sparring.
 */

export type TechniqueKind = "stance" | "footwork" | "punch" | "defence" | "combination";

export interface Technique {
  /** Stable kebab-case id. Saved progress refers to it, so never rename one. */
  id: string;
  name: string;
  kind: TechniqueKind;
  /** Stage number, matching Curriculum.stages. */
  stage: number;
  /** Short things to do. */
  cues: string[];
  /** Common errors the learner can spot alone. */
  mistakes: string[];
  /** One solo drill. */
  drill: string;
  /** Something the learner can check alone (mirror or own video). */
  passTest: string;
  /** Technique ids that must be passed before this one unlocks. */
  requires: string[];
}

export interface Curriculum {
  id: "boxing";
  title: string;
  stages: { number: number; title: string; goal: string }[];
  /** In teaching order. */
  techniques: Technique[];
}

export interface TechniqueProgress {
  /** ISO time the learner passed it by self-check. */
  passedAt?: string;
  /** "YYYY-MM-DD" */
  lastDrilledOn?: string;
  timesDrilled: number;
}

/** locked: a requirement is not passed. ready: open, never drilled. */
export type TechniqueStatus = "locked" | "ready" | "drilling" | "passed";

export interface TechniqueView extends Technique {
  status: TechniqueStatus;
  progress: TechniqueProgress;
}

export const PAIN_LEVELS = ["none", "mild", "sharp"] as const;
export type PainLevel = (typeof PAIN_LEVELS)[number];

export const SESSION_MINUTES = [10, 20, 30, 45] as const;

export const LIMITS = {
  painWhere: 100,
  note: 500,
  rounds: { min: 1, max: 5 },
  workSec: { min: 60, max: 180 },
  restSec: { min: 30, max: 90 },
} as const;

export interface SessionBlock {
  techniqueId: string;
  title: string;
  rounds: number;
  workSec: number;
  restSec: number;
  instructions: string[];
  selfCheck: string;
}

export interface SessionPlan {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  pain: PainLevel;
  painWhere: string;
  minutes: number;
  intro: string;
  warmup: string[];
  blocks: SessionBlock[];
  cooldown: string[];
  /** "basic" means built by fixed rules because the AI was unavailable. */
  source: "ai" | "basic";
  createdAt: string;
  completedAt?: string;
}

export interface MartialArtsData {
  /** Null when no master subject is active. */
  subject: { id: string; name: string; kind: string } | null;
  today: string;
  curriculum: { title: string; stages: Curriculum["stages"] };
  /** All techniques in teaching order. */
  techniques: TechniqueView[];
  /** Today's plan, or null. */
  plan: SessionPlan | null;
}

export interface MakeSessionInput {
  pain: PainLevel;
  painWhere: string;
  minutes: number;
  /** Chest pain, dizziness, fainting, breathlessness or a recent head knock. Stops the session. */
  redFlag?: boolean;
}

export interface CompleteSessionInput {
  planId: string;
  /** 1 to 10 */
  effort: number;
  /** 1 to 5 */
  feel: number;
  note: string;
}

export type MartialArtsResult = { ok: true; data: MartialArtsData } | { ok: false; error: string };
