// src/features/practice/debate/types/index.ts
/**
 * Zod schemas + TypeScript types for the Debate Engine API
 * (Backend/practice/debate/api.md).
 */
import { z } from "zod";
import type { PracticeChatMessage } from "@/features/practice/components/chat/types";

export const debateSides = ["pro", "con"] as const;
export const turnStrategies = ["attack", "defend", "counter"] as const;
export const rhetoricalStances = ["aggressive", "defensive", "moderate", "socratic"] as const;
export const turnModes = ["type", "ai"] as const;
/** "auto" lets the model pick a length that fits the point. The rest are fixed targets. */
export const statementLengths = ["auto", "very-short", "short", "medium", "long"] as const;

/** Which side the user argues. "both" lets the user write or generate every statement. */
export const userSides = ["pro", "con", "both"] as const;
export type UserSide = (typeof userSides)[number];

export const DebateSideSchema = z.enum(debateSides);
export const TurnStrategySchema = z.enum(turnStrategies);
export const RhetoricalStanceSchema = z.enum(rhetoricalStances);
export const TurnModeSchema = z.enum(turnModes);
export const StatementLengthSchema = z.enum(statementLengths);
export type DebateSide = z.infer<typeof DebateSideSchema>;
export type TurnStrategy = z.infer<typeof TurnStrategySchema>;
export type RhetoricalStance = z.infer<typeof RhetoricalStanceSchema>;
export type TurnMode = z.infer<typeof TurnModeSchema>;
export type StatementLength = z.infer<typeof StatementLengthSchema>;

export const PersonaFormSchema = z.object({
  archetype: z.string().trim().min(1, "Pick an archetype").max(300),
  style: z.string().trim().min(1, "Describe the speech style").max(300),
  intensity: z.number().int().min(1).max(10).default(7),
  influences: z.string().trim().min(1, "List some influences").max(500),
  topic: z.string().trim().min(1, "Type a topic, or press Surprise me.").max(300, "Keep the topic under 300 characters."),
  side: DebateSideSchema.default("con"),
  /** Optional so drafts saved before this field still load. Missing means "pro". */
  mySide: z.enum(userSides).optional(),
  custom_constraints: z.string().trim().max(500).optional(),
});
export type PersonaFormValues = z.infer<typeof PersonaFormSchema>;

export const PersonaProfileSchema = z.object({
  persona_name: z.string(),
  system_prompt: z.string(),
  overall_stance: RhetoricalStanceSchema,
  strategic_priorities: z.array(z.string()),
  core_values: z.array(z.string()),
  linguistic_quirks: z.array(z.string()),
});
export type PersonaProfile = z.infer<typeof PersonaProfileSchema>;

export const PersonaResponseSchema = z.object({
  persona: PersonaProfileSchema,
  status: z.string().default("success"),
});
export type PersonaResponse = z.infer<typeof PersonaResponseSchema>;

export const DebateTurnRequestSchema = z.object({
  system_prompt: z.string().min(1),
  topic: z.string().min(1),
  context: z.string().nullable().optional(),
  history: z.array(z.object({ role: z.string(), content: z.string() })).default([]),
  strategy: TurnStrategySchema,
  evidence: z.string().nullable().optional(),
  instructions: z.string().nullable().optional(),
  length: StatementLengthSchema.default("auto"),
});
export type DebateTurnRequest = z.infer<typeof DebateTurnRequestSchema>;

/**
 * One AI turn. `spoken_argument` is the only part shown in the chat. The other fields are short
 * notes for the "Notes on the last turn" panel, outside the chat.
 */
export const DebateTurnResponseSchema = z.object({
  spoken_argument: z.string(),
  opponent_analysis: z.string(),
  core_claim: z.string(),
  closing_question: z.string(),
  status: z.string().default("success"),
});
export type DebateTurnResponse = z.infer<typeof DebateTurnResponseSchema>;

/** Asks for topic ideas. `direction` steers them, `avoid` lists topics already shown. */
export const TopicSuggestionsRequestSchema = z.object({
  direction: z.string().trim().max(200).optional(),
  avoid: z.array(z.string().max(300)).max(100).default([]),
});
export type TopicSuggestionsRequest = z.infer<typeof TopicSuggestionsRequestSchema>;

export const TopicSuggestionsResponseSchema = z.object({
  /** UUID of this batch of ideas. */
  batchId: z.string().min(1),
  /** Each idea has its own UUID. */
  topics: z
    .array(z.object({ id: z.string().min(1), text: z.string().trim().min(5).max(200) }))
    .min(3)
    .max(8),
  status: z.string().default("success"),
});
export type TopicSuggestionsResponse = z.infer<typeof TopicSuggestionsResponseSchema>;

/** Rewrites one topic into a sharper, arguable proposition. */
export const ImproveTopicRequestSchema = z.object({
  topic: z.string().trim().min(3).max(300),
  direction: z.string().trim().max(200).optional(),
});
export type ImproveTopicRequest = z.infer<typeof ImproveTopicRequestSchema>;

export const ImproveTopicResponseSchema = z.object({
  /** UUID of the improved topic. */
  id: z.string().min(1),
  topic: z.string().trim().min(5).max(200),
  status: z.string().default("success"),
});
export type ImproveTopicResponse = z.infer<typeof ImproveTopicResponseSchema>;

export const JudgeRequestSchema = z.object({
  topic: z.string().min(1),
  pro_transcript: z.string(),
  con_transcript: z.string(),
});
export type JudgeRequest = z.infer<typeof JudgeRequestSchema>;

export const JudgeResponseSchema = z.object({
  pro_score: z.number().int().min(0).max(10),
  con_score: z.number().int().min(0).max(10),
  strongest_argument: z.object({ side: DebateSideSchema, claim: z.string() }),
  weakest_argument: z.object({ side: DebateSideSchema, claim: z.string() }),
  winner: z.enum(["pro", "con", "tie"]),
  reasoning: z.string(),
  judge_comments: z.string(),
  status: z.string().default("success"),
});
export type JudgeResponse = z.infer<typeof JudgeResponseSchema>;

/** Composer payload for a single debate turn (either side, typed or AI). */
export interface TurnPayload {
  side: DebateSide;
  mode: TurnMode;
  /** Typed statement ("type") or an optional direction for the AI ("ai"). */
  text: string;
  strategy: TurnStrategy;
  evidence: string;
  /** Only used for "ai" turns. */
  length: StatementLength;
}

/** Persisted client-side session state for an ongoing debate. */
export interface DebateSession {
  topic: string;
  proPersona: PersonaProfile;
  conPersona: PersonaProfile;
  /** Backend-format exchange history ({role, content}). */
  history: { role: string; content: string }[];
  /** UI transcript for ChatTranscript. */
  log: PracticeChatMessage[];
  /** Latest AI turn's structured output, shown as an analysis card. */
  lastTurn: DebateTurnResponse | null;
  proTranscript: string;
  conTranscript: string;
  complete: boolean;
  verdict: JudgeResponse | null;
  /** Every spoken statement with its origin. Optional so sessions saved before this field still load. */
  statements?: DebateStatement[];
  /** Optional: sessions saved before this field behave as "both". */
  userSide?: UserSide;
}

/** Feedback on one typed statement. Reasoning fields come before the rating, as in the other generators. */
export const CoachNotesSchema = z.object({
  strength: z.string(),
  weakness: z.string(),
  suggestion: z.string(),
  rating: z.number().int().min(1).max(5),
});
export type CoachNotes = z.infer<typeof CoachNotesSchema>;

export const DebateStatementSchema = z.object({
  id: z.string().min(1),
  side: DebateSideSchema,
  /** "typed" = the user wrote it; "ai" = the model generated it. */
  source: z.enum(["typed", "ai"]),
  text: z.string(),
  coach: CoachNotesSchema.nullable(),
});
export type DebateStatement = z.infer<typeof DebateStatementSchema>;

export const CoachRequestSchema = z.object({
  topic: z.string().min(1).max(300),
  side: DebateSideSchema,
  statement: z.string().trim().min(1).max(4000),
  context: z.array(z.object({ side: DebateSideSchema, text: z.string().max(4000) })).max(10),
});
export type CoachRequest = z.infer<typeof CoachRequestSchema>;

export const CoachResponseSchema = CoachNotesSchema.extend({
  status: z.string().default("success"),
});
export type CoachResponse = z.infer<typeof CoachResponseSchema>;

export const DebateRecordEntrySchema = z.object({
  sessionId: z.string(),
  name: z.string(),
  topic: z.string(),
  updatedAt: z.string(),
  winner: z.enum(["pro", "con", "tie"]),
  proScore: z.number().int(),
  conScore: z.number().int(),
  userSide: z.enum(userSides).optional(),
});
export type DebateRecordEntry = z.infer<typeof DebateRecordEntrySchema>;

/** Summary of the user's judged debates. `entries` is the newest few; `totals` covers all of them. */
export const DebateRecordSchema = z.object({
  entries: z.array(DebateRecordEntrySchema),
  totals: z.object({
    judged: z.number().int(),
    proWins: z.number().int(),
    conWins: z.number().int(),
    ties: z.number().int(),
    /** Debates where the user argued one side. */
    won: z.number().int(),
    lost: z.number().int(),
  }),
});
export type DebateRecord = z.infer<typeof DebateRecordSchema>;

/** A judged debate that was replaced or cleared, kept so it stays in the record. */
export const PastVerdictSchema = z.object({
  topic: z.string(),
  userSide: z.enum(userSides).optional(),
  winner: z.enum(["pro", "con", "tie"]),
  pro_score: z.number().int(),
  con_score: z.number().int(),
  at: z.string(),
});
export type PastVerdict = z.infer<typeof PastVerdictSchema>;
