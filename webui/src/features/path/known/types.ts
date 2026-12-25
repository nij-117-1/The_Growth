/** Data for "Get known". Client-safe. Every record belongs to one path (`pathId`). */
import { z } from "zod";

export const ENTRY_TYPES = ["talk", "article", "competition", "project", "award", "volunteering"] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export const TYPE_LABELS: Record<EntryType, string> = {
  talk: "Talk or presentation",
  article: "Article or paper",
  competition: "Competition",
  project: "Project",
  award: "Award",
  volunteering: "Volunteering",
};

export const KNOWN_LIMITS = {
  title: 120,
  note: 500,
  link: 500,
  name: 80,
  about: 1500,
  /** Entries per path. */
  entries: 200,
  /** Entries sent to the AI in one draft. */
  aiEntries: 20,
} as const;

export const FIRST_DAY = "1950-01-01";

/** An http(s) address, normalised so it is safe inside `<...>` in Markdown. Empty means no link. */
const LinkSchema = z
  .string()
  .trim()
  .max(KNOWN_LIMITS.link)
  .transform((value, context) => {
    if (!value) return "";
    try {
      const url = new URL(value);
      if ((url.protocol === "http:" || url.protocol === "https:") && url.href.length <= KNOWN_LIMITS.link) return url.href;
    } catch {
      // handled below
    }
    context.addIssue({ code: "custom", message: "Use a full web address that starts with https:// or http://" });
    return z.NEVER;
  });

const isRealDay = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

export const EntryInputSchema = z.object({
  type: z.enum(ENTRY_TYPES),
  title: z.string().trim().min(1, "Give it a title.").max(KNOWN_LIMITS.title),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.")
    .refine(isRealDay, "Pick a real date.")
    .refine((value) => value >= FIRST_DAY, "Pick a date after 1949."),
  link: LinkSchema,
  note: z.string().trim().max(KNOWN_LIMITS.note),
  /** The ladder idea this entry came from, or empty. */
  ideaId: z.string().max(64),
});
export type EntryInput = z.input<typeof EntryInputSchema>;

export const EntrySchema = EntryInputSchema.extend({
  id: z.string().min(1).max(64),
  pathId: z.string().min(1).max(64),
  createdAt: z.string(),
});
export type Entry = z.output<typeof EntrySchema>;

export const ProfileSchema = z.object({
  pathId: z.string().min(1).max(64),
  name: z.string().trim().max(KNOWN_LIMITS.name),
  about: z.string().trim().max(KNOWN_LIMITS.about),
});
export type Profile = z.output<typeof ProfileSchema>;

export interface KnownDoc {
  entries: Entry[];
  profiles: Profile[];
}

export const DRAFT_KINDS = ["bio", "post"] as const;
export type DraftKind = (typeof DRAFT_KINDS)[number];
