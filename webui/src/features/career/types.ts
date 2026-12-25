/** Job-ready board, CV and application tracker. Client-safe. */
import { z } from "zod";

export const CAREER_LIMITS = { targets: 8, skills: 30, applications: 200, short: 120, note: 1500, cv: 3000 } as const;

export const SKILL_STATUS = { show: "Can show", learning: "Learning", missing: "Missing" } as const;
export type SkillStatus = keyof typeof SKILL_STATUS;

export const APP_STATUS = { saved: "Saved", applied: "Applied", interview: "Interview", offer: "Offer", closed: "Closed" } as const;
export type AppStatus = keyof typeof APP_STATUS;

const id = z.string().min(1).max(64);
const short = z.string().trim().max(CAREER_LIMITS.short);
const note = z.string().trim().max(CAREER_LIMITS.note);
const day = z.union([z.literal(""), z.iso.date("Pick a real date.")]);

export const TargetSchema = z.object({
  id,
  role: short.min(1, "Name the job you want."),
  skills: z
    .array(z.object({ id, name: short.min(1, "Give every skill a name."), status: z.enum(["show", "learning", "missing"]), proof: short.default("") }))
    .max(CAREER_LIMITS.skills),
});
export type Target = z.infer<typeof TargetSchema>;

export const ApplicationSchema = z.object({
  id,
  company: short.min(1, "Name the company."),
  role: short.min(1, "Name the job."),
  status: z.enum(["saved", "applied", "interview", "offer", "closed"]),
  appliedOn: day,
  followUpOn: day,
  /** After a real interview: what was asked, what went well, what was hard. */
  asked: note,
  wentWell: note,
  hard: note,
});
export type Application = z.infer<typeof ApplicationSchema>;

const long = z.string().trim().max(CAREER_LIMITS.cv);

export const CvSchema = z.object({
  name: short,
  contact: short,
  summary: long,
  experience: long,
  education: long,
  /** Ids of "Get known" entries and milestones to include. */
  include: z.array(id).max(100),
});
export type Cv = z.infer<typeof CvSchema>;

export const EMPTY_CV: Cv = { name: "", contact: "", summary: "", experience: "", education: "", include: [] };

export interface CareerDoc {
  targets: Target[];
  applications: Application[];
  cv: Cv;
}

/** Something the person already recorded elsewhere in the app, offered as a CV line. */
export interface Evidence {
  id: string;
  text: string;
}
