/** Server Actions for the Story Bank. The owner always comes from validateIdentity(). */
"use server";

import { z } from "zod";
import { removeActivity } from "@/features/activity-log/lib/store";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { updateUserData } from "@/features/user-data/lib/user-data-store";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { logDone } from "../communication/log";
import { ShapeSchema, StoryInputSchema, readStories, upsertStory, type Story, type StoryInput, type StoryShape } from "./lib/schema";

const NAMESPACE = "story-bank";
const idSchema = z.string().min(1).max(60);

async function change(username: string, apply: (stories: Story[]) => Story[]): Promise<Story[]> {
  return readStories(await updateUserData<unknown>(username, NAMESPACE, [], (raw) => apply(readStories(raw))));
}

export async function saveStoryAction(id: string | null, input: StoryInput): Promise<ActionResult<Story[]>> {
  const { username } = await validateIdentity();
  return safeAction(async () => {
    const parsed = StoryInputSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError(parsed.error.issues[0]?.message ?? "Check the story.");
    const target = id === null ? null : idSchema.parse(id);
    return change(username, (stories) => upsertStory(stories, parsed.data, target, crypto.randomUUID(), new Date().toISOString()));
  }, "The story could not be saved. Try again.");
}

export async function deleteStoryAction(id: string): Promise<ActionResult<Story[]>> {
  const { username } = await validateIdentity();
  return safeAction(async () => {
    const target = idSchema.parse(id);
    return change(username, (stories) => stories.filter((story) => story.id !== target));
  }, "The story could not be deleted. Try again.");
}

export async function addToldAction(id: string, reaction: string): Promise<ActionResult<Story[]>> {
  const { username } = await validateIdentity();
  return safeAction(async () => {
    const target = idSchema.parse(id);
    const entry = { id: crypto.randomUUID(), day: dateKey(new Date()), reaction: z.string().trim().max(500).parse(reaction) };
    const stories = await change(username, (all) => all.map((story) => (story.id === target ? { ...story, told: [...story.told, entry].slice(-50) } : story)));
    await logDone(username, `practice:story-told:${entry.id}`, { source: "practice", area: "people", proof: "self", label: "Told a story to someone" });
    return stories;
  }, "That could not be saved. Try again.");
}

export async function removeToldAction(id: string, toldId: string): Promise<ActionResult<Story[]>> {
  const { username } = await validateIdentity();
  return safeAction(async () => {
    const target = idSchema.parse(id);
    const entry = idSchema.parse(toldId);
    const stories = await change(username, (all) => all.map((story) => (story.id === target ? { ...story, told: story.told.filter((item) => item.id !== entry) } : story)));
    await removeActivity(username, [`practice:story-told:${entry}`]);
    return stories;
  }, "That could not be removed. Try again.");
}

const FeedbackSchema = z.object({
  what_a_listener_would_remember: z.string(),
  why_it_matters_reasoning: z.string(),
  why_it_matters: z.enum(["clear", "partly clear", "not clear yet"]),
  one_change: z.string(),
});
export type StoryFeedback = z.infer<typeof FeedbackSchema>;

const SHAPE_INSTRUCTIONS = [
  "You help someone shape a true story they will tell out loud.",
  "Keep every fact, name, number, place, and outcome from the input. Do not add events, people, or results that are not there.",
  "You may cut repetition, put events in time order, make the problem and the turn concrete, and make the point one sentence a listener can repeat.",
  "Keep the speaker's first-person voice and plain words. Short sentences are easier to say out loud.",
  "If a part is empty, return it empty. In what_changed, say in one or two plain sentences what you changed and why, and flag anything that looks unclear or that you could not check.",
].join(" ");

export async function storyShapeAction(input: StoryInput): Promise<ActionResult<StoryShape>> {
  await validateIdentity();
  return safeAction(async () => {
    const parsed = StoryInputSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Check the story.");
    const story = parsed.data;
    if (!story.scene && !story.problem && !story.turn && !story.point) {
      throw new UserFacingError("Write at least one part first, then ask for help shaping it.");
    }
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      masterSubject: null,
      instructions: SHAPE_INSTRUCTIONS,
      sections: [
        { label: "Scene", value: story.scene },
        { label: "Problem", value: story.problem },
        { label: "Turn", value: story.turn },
        { label: "Point", value: story.point },
      ],
      schema: ShapeSchema,
      toolName: "return_shaped_story",
      toolDescription: "Return the four story parts, tightened without new facts, and what changed.",
    });
    if (!result.ok) throw new UserFacingError(result.error);
    return result.data;
  }, "Shaping is not available right now. Your text is still here.");
}

export async function storyFeedbackAction(input: StoryInput): Promise<ActionResult<StoryFeedback>> {
  await validateIdentity();
  return safeAction(async () => {
    const parsed = StoryInputSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Check the story.");
    const story = parsed.data;
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      masterSubject: null,
      instructions: "You are a listener hearing this true story for the first time. Judge only whether you would know why it matters. Be kind and concrete. Do not rewrite the story and do not invent events.",
      sections: [
        { label: "Scene", value: story.scene },
        { label: "Problem", value: story.problem },
        { label: "Turn", value: story.turn },
        { label: "Point", value: story.point },
      ],
      schema: FeedbackSchema,
      toolName: "return_listener_view",
      toolDescription: "Return what a listener would take from the story and one change.",
    });
    if (!result.ok) throw new UserFacingError(result.error);
    return result.data;
  }, "Feedback is not available right now. Try again.");
}
