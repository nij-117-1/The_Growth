// src/features/practice/flattery-trainer/lib/schemas.ts
/**
 * Flattery Trainer contracts: what the browser sends, and what the model must return.
 * Property order is the order the model writes, so reasoning comes before scores. Client-safe.
 */
import { z } from "zod";

export const MAX_TURNS = 6;
export const MAX_MESSAGE = 600;

export const PEOPLE = ["Manager", "Teammate", "Friend", "Partner or family", "Someone you just met"] as const;
export const DIFFICULTIES = ["Easy: takes praise well", "Medium: a bit modest", "Hard: suspects flattery"] as const;
export const FEELINGS = ["warmed", "neutral", "suspicious"] as const;
export type Feeling = (typeof FEELINGS)[number];

export const setupSchema = z.object({
  person: z.enum(PEOPLE),
  difficulty: z.enum(DIFFICULTIES),
  real_situation: z.string().trim().max(800),
});
export type Setup = z.infer<typeof setupSchema>;

export const scenarioSchema = z.object({
  title: z.string().min(3).max(120).describe("Short name of the moment."),
  situation: z.string().min(20).max(900).describe("Where you are and what just happened, addressed to the user as 'you'."),
  person_name: z.string().min(1).max(60).describe("First name or role of the other person."),
  person_role: z.string().min(1).max(120).describe("Who they are to the user."),
  details: z.array(z.string().min(3).max(240)).min(2).max(4).describe("Things the user noticed that could be praised specifically."),
  temperament: z.string().min(10).max(400).describe("Private: how this person reacts to praise and what they really care about."),
  opening_line: z.string().min(2).max(400).describe("What they say first. It must not ask for praise."),
});
export type Scenario = z.infer<typeof scenarioSchema>;

export const messageSchema = z.object({
  role: z.enum(["you", "them"]),
  text: z.string().min(1).max(MAX_MESSAGE * 2),
  /** Set on their replies: how the line before it landed, and what they thought. */
  feeling: z.enum(FEELINGS).optional(),
  thought: z.string().max(600).optional(),
});
export type Message = z.infer<typeof messageSchema>;

export const replyRequestSchema = z.object({
  scenario: scenarioSchema,
  history: z.array(messageSchema).max(MAX_TURNS * 2),
  message: z.string().trim().min(1, "Say something first.").max(MAX_MESSAGE, `Keep it under ${MAX_MESSAGE} characters.`),
});
export type ReplyRequest = z.infer<typeof replyRequestSchema>;

export const replySchema = z.object({
  private_thought: z.string().min(3).max(500).describe("What they honestly think of the user's last line. Write this first."),
  feeling: z.enum(FEELINGS).describe("How that line landed, decided after the thought."),
  reply: z.string().min(1).max(600).describe("What they say out loud, in character."),
});
export type Reply = z.infer<typeof replySchema>;

export const reportRequestSchema = z.object({
  scenario: scenarioSchema,
  history: z.array(messageSchema).min(2, "Say at least one line first.").max(MAX_TURNS * 2),
});
export type ReportRequest = z.infer<typeof reportRequestSchema>;

const score = z.number().int().min(0).max(10);

export const reportSchema = z.object({
  worked: z.array(z.string().min(3)).max(3).describe("What the user did that landed. Empty if nothing did."),
  fell_flat: z.array(z.string().min(3)).max(3).describe("What sounded generic, overdone or self-serving."),
  weakest_line: z.string().describe("The user's weakest line, quoted exactly."),
  better_line: z.string().min(3).describe("A stronger version in the user's own voice, using only facts from the moment."),
  next_focus: z.string().min(3).describe("One thing to try on the retry."),
  specific: score.describe("Named something concrete they did."),
  believable: score.describe("Proportionate and sounded meant."),
  fitting: score.describe("Suited the relationship and the moment."),
  about_them: score.describe("About them, with no hidden request and not turned back to the user."),
  landed: z.enum(FEELINGS).describe("How the whole conversation left them, decided last."),
});
export type Report = z.infer<typeof reportSchema>;

export const REPORT_ORDER = {
  reasoning: ["worked", "fell_flat", "weakest_line", "better_line", "next_focus"],
  numeric: ["specific", "believable", "fitting", "about_them", "landed"],
} as const;
