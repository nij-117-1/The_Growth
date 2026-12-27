// src/features/practice/extempore/lib/rating.ts
/**
 * Rating contract for one Extempore take: the four criteria, the AI output schema, and the
 * self-versus-AI comparison. No server-only imports, so the browser can use it too.
 */
import { z } from "zod";

export const CRITERIA = [
  { key: "point", label: "Clear point", question: "Could a listener say your main point in one sentence?" },
  { key: "structure", label: "Organised", question: "Did it have a start, a middle and an end?" },
  { key: "delivery", label: "Confident delivery", question: "Steady pace, few fillers, no long freezes." },
  { key: "time", label: "Time", question: "How close was it to the time you set?" },
] as const;

export type CriterionKey = (typeof CRITERIA)[number]["key"];
export type Scores = Record<CriterionKey, number>;
export const SCORE_MIN = 1;
export const SCORE_MAX = 5;

const score = z.number().int().min(SCORE_MIN).max(SCORE_MAX);

/** Each reasoning field comes before every score, so the model cannot score first. */
export const extemporeRatingSchema = z.object({
  point_reasoning: z.string().trim().min(1).max(300).describe("Quote or paraphrase the main point, or say it was hard to find."),
  structure_reasoning: z.string().trim().min(1).max(300).describe("Name the beginning, middle and end you found, or what was missing."),
  delivery_reasoning: z.string().trim().min(1).max(300).describe("Use only the fillers, pauses and pace given. Say delivery was judged from those measures."),
  time_reasoning: z.string().trim().min(1).max(300).describe("Compare the spoken length with the time set."),
  point_score: score,
  structure_score: score,
  delivery_score: score,
  time_score: score,
  strongest: z.string().trim().min(1).max(200).describe("The one thing the speaker did best, with a short quote if useful."),
  next_step: z.string().trim().min(1).max(200).describe("One small thing to try in the next take."),
});

export type ExtemporeRating = z.infer<typeof extemporeRatingSchema>;

export const RATING_ORDER = {
  reasoning: ["point_reasoning", "structure_reasoning", "delivery_reasoning", "time_reasoning"],
  numeric: ["point_score", "structure_score", "delivery_score", "time_score"],
};

export const RATING_TOOL_NAME = "rate_extempore_take";
export const RATING_TOOL_DESCRIPTION = "Return the reasoning for each criterion first, then its 1 to 5 score, the strongest point, and one next step.";

export const RATING_INSTRUCTIONS = `You are a speaking coach rating ONE impromptu talk. The speaker chose or was given a topic and spoke without a script.
- Rate the words in the transcript for the four criteria. Write each reasoning before its score.
- Quote a few words from the transcript when you can. Do not invent what the speaker meant to say.
- Delivery: you only have the transcript and rough measures (filler words, long pauses, pace). Say that, and judge delivery from those only.
- Transcripts often drop "um" and "uh", so never claim there were no fillers.
- Scores are whole numbers from 1 (not yet) to 5 (very well). Be fair: a short take cannot score high on structure or time.
- Encourage without flattery. Do not judge the person.`;

/** The four self-or-AI scores as a full set, once the AI rating exists. */
export function aiScores(rating: ExtemporeRating): Scores {
  return { point: rating.point_score, structure: rating.structure_score, delivery: rating.delivery_score, time: rating.time_score };
}

export function aiReasons(rating: ExtemporeRating): Record<CriterionKey, string> {
  return { point: rating.point_reasoning, structure: rating.structure_reasoning, delivery: rating.delivery_reasoning, time: rating.time_reasoning };
}

export interface CriterionComparison {
  key: CriterionKey;
  label: string;
  question: string;
  self?: number;
  ai?: number;
}

/** One row per criterion, with whichever scores exist. */
export function compareScores(self: Partial<Scores> | undefined, ai: Scores | undefined): CriterionComparison[] {
  return CRITERIA.map((criterion) => ({
    key: criterion.key,
    label: criterion.label,
    question: criterion.question,
    self: self?.[criterion.key],
    ai: ai?.[criterion.key],
  }));
}

/** Plain words for the gap between two scores. Never colour alone. */
export function describeGap(self?: number, ai?: number): string {
  if (self === undefined || ai === undefined) return "";
  if (self === ai) return "Same score";
  return ai > self ? `AI scored ${ai - self} higher` : `You scored ${self - ai} higher`;
}

/** Average of the scores given, one decimal place, or null when none were given. */
export function averageOf(scores: Partial<Scores> | Scores | undefined): number | null {
  const values = Object.values(scores ?? {}).filter((value): value is number => typeof value === "number");
  if (!values.length) return null;
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}
