/** Courses the learner booked or attended. Pure rules, client-safe. */
import { z } from "zod";

export const COURSE_SKILLS = { "first-aid": "First aid", swimming: "Swimming", "self-defence": "Self-defence" } as const;
export const MAX_RECORDS = 100;

const day = z.iso.date();

export const CourseInput = z.object({
  skill: z.enum(["first-aid", "swimming", "self-defence"]),
  course: z.string().trim().min(1).max(120),
  /** Lesson or course date. */
  date: day,
  attended: z.boolean(),
  /** Certificate expiry, as printed on it. */
  expires: z.union([day, z.literal("")]),
  note: z.string().trim().max(500),
});
export type CourseInput = z.infer<typeof CourseInput>;

const Stored = CourseInput.extend({ id: z.string().min(1).max(60) });
export type CourseRecord = z.infer<typeof Stored>;

/** Reads stored data, dropping anything unusable. */
export function normalizeRecords(raw: unknown): CourseRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const parsed = Stored.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

export function recordStatus(r: CourseRecord, today: string): string {
  if (!r.attended) return r.date >= today ? "Booked" : "Booked date has passed: did you attend?";
  if (!r.expires) return "Attended";
  return r.expires < today ? "Certificate expired: book a refresher" : `Attended, certificate valid to ${r.expires}`;
}
