/** Client-safe types and limits for Real Situations. */
import { z } from "zod";
import { PACK_IDS, type PackId } from "../types";

export const SITUATION_LIMITS = { who: 100, detail: 600, message: 800, turns: 8, saved: 30, feedback: 600 } as const;

/** Scenario id for a situation the person describes. */
export const OWN_ID = "own";

export const talkSchema = z.object({
  pack: z.enum(PACK_IDS),
  scenarioId: z.string().max(40),
  /** Own situations only: who the AI plays. */
  who: z.string().trim().max(SITUATION_LIMITS.who),
  detail: z.string().trim().max(SITUATION_LIMITS.detail),
  /** Turns after the opening line. They alternate and start with the person. */
  messages: z
    .array(z.object({ from: z.enum(["you", "them"]), text: z.string().trim().min(1).max(SITUATION_LIMITS.message * 2) }))
    .min(1)
    .max(SITUATION_LIMITS.turns * 2)
    .refine((list) =>
      list.every((m, i) => m.from === (i % 2 ? "them" : "you") && (m.from === "them" || m.text.length <= SITUATION_LIMITS.message)),
    ),
});

export type TalkInput = z.input<typeof talkSchema>;
export type TalkMessage = TalkInput["messages"][number];

export const savedSchema = z.object({
  id: z.string().min(1).max(64),
  /** "" when the person had no path. */
  pathId: z.string().max(64),
  title: z.string().max(120),
  wentWell: z.string().max(SITUATION_LIMITS.feedback),
  changeOne: z.string().max(SITUATION_LIMITS.feedback),
  betterLine: z.string().max(SITUATION_LIMITS.feedback),
  createdAt: z.string().max(40),
});
export type SavedFeedback = z.infer<typeof savedSchema>;

export type Feedback = Pick<SavedFeedback, "wentWell" | "changeOne" | "betterLine">;

export interface FeedbackResult {
  feedback: Feedback;
  safetyConcern: boolean;
  /** Null when it was not saved (safety concern, or the save failed). */
  saved: SavedFeedback | null;
}

export interface ActivePathInfo {
  pack: PackId;
  field: string;
  goal: string;
}
