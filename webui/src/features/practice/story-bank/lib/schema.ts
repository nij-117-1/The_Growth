/** Story Bank: true stories a person wants to tell well. Client-safe. */
import { z } from "zod";

export const MAX_STORIES = 100;
export const LENGTHS = [30, 60, 120] as const;

const part = z.string().trim().max(1000);
export const StoryInputSchema = z.object({
  title: z.string().trim().min(1, "Give the story a short name.").max(100),
  scene: part,
  problem: part,
  turn: part,
  point: part,
});
export type StoryInput = z.infer<typeof StoryInputSchema>;

export const StorySchema = StoryInputSchema.extend({
  id: z.string(),
  createdAt: z.string(),
  told: z.array(z.object({ id: z.string(), day: z.string(), reaction: z.string() })),
});
export type Story = z.infer<typeof StorySchema>;

/** What the AI "shape" step returns: tighter wording for the four parts, and a plain note on what changed. */
export const ShapeSchema = z.object({
  scene: part,
  problem: part,
  turn: part,
  point: part,
  what_changed: z.string().trim().max(600),
});
export type StoryShape = z.infer<typeof ShapeSchema>;

/** Puts a suggestion into the four parts only. The title and the telling history never change. */
export function applyShape(input: StoryInput, shape: Pick<StoryInput, "scene" | "problem" | "turn" | "point">): StoryInput {
  return { ...input, scene: shape.scene, problem: shape.problem, turn: shape.turn, point: shape.point };
}

export function readStories(raw: unknown): Story[] {
  return (Array.isArray(raw) ? raw : []).flatMap((item) => {
    const parsed = StorySchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Adds a story, or changes the text of one that exists. History is kept. */
export function upsertStory(stories: Story[], input: StoryInput, id: string | null, newId: string, now: string): Story[] {
  if (id) return stories.map((story) => (story.id === id ? { ...story, ...input } : story));
  if (stories.length >= MAX_STORIES) throw new Error(`You can keep up to ${MAX_STORIES} stories. Delete one first.`);
  return [{ ...input, id: newId, createdAt: now, told: [] }, ...stories];
}
