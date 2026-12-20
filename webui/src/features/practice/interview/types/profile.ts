// src/features/practice/interview/types/profile.ts
/**
 * Saved candidate profiles. One account can hold several profiles; each one fills the candidate
 * fields of the interview setup. Profiles belong to the signed-in owner only.
 */
import { z } from "zod";

export const MAX_INTERVIEW_PROFILES = 50;

export const InterviewProfileInputSchema = z.object({
  name: z.string().trim().min(1, "Enter a profile name").max(200),
  experience: z.string().trim().min(1, "Describe the experience").max(1000),
  skills: z.string().trim().min(1, "List the skills").max(1000),
});
export type InterviewProfileInput = z.infer<typeof InterviewProfileInputSchema>;

/** Keeps the last interviews per profile. Older ones drop off. */
export const MAX_PROFILE_INTERVIEWS = 20;

/**
 * A finished interview kept on its profile. It holds scores and topics only, not the candidate's
 * answers, so the stored history carries less personal data.
 */
export const InterviewSummarySchema = z.object({
  id: z.string().min(1).max(64),
  finishedAt: z.string().min(1).max(40),
  questionsAnswered: z.number().int().min(0).max(200),
  maxQuestions: z.number().int().min(0).max(200),
  overallScore: z.number().min(0).max(10),
  /** Null until enough answers exist for a trend. */
  trend: z.enum(["improving", "stable", "declining"]).nullable(),
  strongAreas: z.array(z.string().max(200)).max(50),
  weakAreas: z.array(z.string().max(200)).max(50),
  log: z
    .array(
      z.object({
        question: z.string().max(2000),
        topic: z.string().max(300),
        difficulty: z.string().max(40),
        score: z.number().min(0).max(10),
        weaknesses: z.array(z.string().max(1000)).max(20),
      }),
    )
    .max(200),
});
export type InterviewSummary = z.infer<typeof InterviewSummarySchema>;

export interface InterviewProfile extends InterviewProfileInput {
  id: string;
  owner: string;
  createdAt: string;
  updatedAt: string;
  /** Finished interviews, newest first. Missing on profiles saved before this existed. */
  interviews?: InterviewSummary[];
}

/** Result of a server call: the data, or a message the user can read. */
export type ProfileActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
