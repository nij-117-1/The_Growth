// src/features/learning/milestones/types.ts
/**
 * Client-safe types for Milestones & Portfolio. A milestone is an observable "level-up":
 * a "can do" statement, how it is verified, and the evidence the learner attached.
 */

export const VERIFICATION_METHODS = ["self-check", "coach", "test", "portfolio"] as const;
export type VerificationMethod = (typeof VERIFICATION_METHODS)[number];

/** What AI and new milestones may choose. The learner trains without a coach; "coach" stays only so stored records keep their value. */
export const AI_VERIFICATION_METHODS = ["self-check", "test", "portfolio"] as const;

export const VERIFICATION_LABELS: Record<VerificationMethod, string> = {
  "self-check": "Self-check",
  coach: "Coach sign-off",
  test: "Test or quiz",
  portfolio: "Portfolio piece",
};

export const MILESTONE_STATUSES = ["not_started", "working", "achieved"] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export const STATUS_LABELS: Record<MilestoneStatus, string> = {
  not_started: "Not started",
  working: "Working on it",
  achieved: "Achieved",
};

export const EVIDENCE_KINDS = ["note", "link", "reflection"] as const;
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number];

export const EVIDENCE_LABELS: Record<EvidenceKind, string> = {
  note: "Note",
  link: "Link",
  reflection: "Reflection",
};

export interface Evidence {
  id: string;
  kind: EvidenceKind;
  /** The note or reflection text. For a link, an optional label. */
  text: string;
  /** http or https address. Only set for links. */
  url?: string;
  createdAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  /** The skill this level-up belongs to, in the learner's words. */
  skill: string;
  /** Optional link to a Skill Architect tree (its id) and one of its root skills (the skill id). */
  treeId?: string;
  nodeId?: string;
  /** The observable "can do" statement. */
  criterion: string;
  verification: VerificationMethod;
  status: MilestoneStatus;
  /** ISO time the milestone was marked achieved. Null unless status is "achieved". */
  achievedAt: string | null;
  /** Position in the learner's ladder, lowest first. */
  order: number;
  evidence: Evidence[];
  /** The master subject this milestone belongs to. */
  masterSubjectId?: string;
  createdAt: string;
  updatedAt: string;
}

/** What the learner edits (and what AI suggestions turn into) before a milestone is saved. */
export interface MilestoneDraft {
  title: string;
  skill: string;
  treeId?: string;
  nodeId?: string;
  criterion: string;
  verification: VerificationMethod;
}

export interface EvidenceDraft {
  kind: EvidenceKind;
  text: string;
  url?: string;
}

/** One AI-suggested milestone, shown for editing before anything is saved. */
export interface MilestoneSuggestion extends MilestoneDraft {
  /** Why this step comes here. */
  why: string;
  /** 1 (easiest) to 5 (hardest). */
  difficulty: number;
}

export interface SuggestionBatch {
  /** The model's reasoning about the progression. */
  reasoning: string;
  /** Safety guidance. Empty for knowledge subjects. */
  safetyNote: string;
  suggestions: MilestoneSuggestion[];
}

export interface TreeOption {
  id: string;
  topic: string;
  skills: { id: string; name: string; level: string }[];
}

export interface SubjectInfo {
  id: string;
  name: string;
  kind: "knowledge" | "physical" | "creative" | "mixed";
}

export interface MilestonesData {
  milestones: Milestone[];
  /** Null when the learner has not chosen a master subject. */
  subject: SubjectInfo | null;
  trees: TreeOption[];
  /** ISO time the data was read on the server. */
  asOf: string;
}

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

export const LIMITS = {
  title: 120,
  skill: 120,
  criterion: 400,
  evidenceText: 2000,
  url: 500,
  maxMilestones: 100,
  maxEvidence: 30,
  topic: 200,
  minSuggestions: 4,
  maxSuggestions: 8,
} as const;
