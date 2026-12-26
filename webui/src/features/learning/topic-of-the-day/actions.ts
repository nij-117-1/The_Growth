// src/features/learning/topic-of-the-day/actions.ts
"use server";

import { recordLearning } from "@/features/learning/lib/activity";

import { z } from "zod";
import { newSeed } from "@/lib/seed";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { TOPIC_OF_THE_DAY_LIMITS } from "./options";
import type { ActionResult, BroadPersona, SavedTopic, TopicLibrary, TopicOfTheDayFormValues } from "./types";
import { dailyDate } from "./lib/daily";
import {
  addBroadTopic,
  addTopic,
  deleteBroadTopic,
  deleteTopics,
  findBroadTopic,
  newId,
  renameBroadTopic,
  setBroadPersona,
  setTopicDone,
  setTopicFocus,
  topicsFor,
} from "./lib/library";
import { addTopicToGeneralTasks, removeTopicGeneralTasks, setTopicGeneralTaskDone } from "./lib/general-tasks";
import { addTopicToLearningList, removeTopicTasks, setTopicTaskDone } from "./lib/learning-list";
import { normalizeTopicOfTheDay } from "./lib/normalize";
import { generateBroadPersona } from "./lib/persona";
import { topicOfTheDayInstructions, topicOfTheDaySchema } from "./lib/schema";
import { changeTopicLibraryFor, loadTopicLibraryFor, requireActiveSubjectId } from "./lib/store";
import { optionalText, requireText } from "./lib/validate";

const TEMPERATURE = 0.8;
/** How many earlier titles are sent so a new day brings a new topic. */
const COVERED_LIMIT = 40;
/** How many of the newest topics are listed by name as reference, so a new topic builds on them. */
const RECENT_LIMIT = 5;

const formSchema = z.object({ focus: z.string(), level: z.string(), context: z.string(), customInstructions: z.string() });
const idSchema = z.string().min(1).max(100);
const idsSchema = z.array(idSchema).min(1).max(500);

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

/** Picks one focused topic inside a broader topic, saves it, and returns it. */
export async function generateTopicOfTheDayAction(
  broadId: string,
  values: TopicOfTheDayFormValues,
): Promise<ActionResult<SavedTopic>> {
  try {
    if (!formSchema.safeParse(values).success || !idSchema.safeParse(broadId).success) {
      return { ok: false, error: "Check the form and try again." };
    }
    const identity = await getCurrentIdentity();
    const subjectId = await requireActiveSubjectId(identity.username);
    const library = await loadTopicLibraryFor(identity.username);
    const broad = findBroadTopic(library, broadId);
    if (!broad) return { ok: false, error: "Broader topic not found." };

    const subject = requireText(broad.name, "Broader topic", TOPIC_OF_THE_DAY_LIMITS.broadTopic);
    const masterSubjectName = await activeSubjectName(identity.username);
    const level = requireText(values.level, "Level", TOPIC_OF_THE_DAY_LIMITS.level);
    const focus = optionalText(values.focus, "Focus", TOPIC_OF_THE_DAY_LIMITS.focus);
    const context = optionalText(values.context, "Context", TOPIC_OF_THE_DAY_LIMITS.context);
    const customInstructions = optionalText(
      values.customInstructions,
      "User instructions",
      TOPIC_OF_THE_DAY_LIMITS.customInstructions,
    );

    // The persona is written once per broader topic. A missing one (older topics, a renamed topic) is written now.
    let persona: BroadPersona | null =
      broad.persona && broad.systemPrompt ? { persona: broad.persona, systemPrompt: broad.systemPrompt } : null;
    if (!persona) {
      persona = await generateBroadPersona(masterSubjectName, broad.name);
      if (persona) {
        const written = persona;
        await changeTopicLibraryFor(identity.username, (current) => setBroadPersona(current, broad.id, written));
      }
    }

    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const date = dailyDate(new Date());
    const topicsUnder = topicsFor(library, broad.id);
    const recent = topicsUnder
      .slice(0, RECENT_LIMIT)
      .map((item) => `- ${item.title || "Untitled topic"}${item.focus ? ` (focus: ${item.focus})` : ""}`)
      .join("\n");
    const llmResult = await runStructured({
      client,
      modelName,
      // The persona goes in the system prompt, after the fixed instructions.
      instructions: persona
        ? `${topicOfTheDayInstructions}\n\nTeacher: ${persona.persona}\n\nSystem prompt for this broader topic (follow it):\n${persona.systemPrompt}`
        : topicOfTheDayInstructions,
      sections: [
        { label: "Current date", value: date },
        { label: "Master subject", value: masterSubjectName },
        { label: "Broader topic", value: subject },
        { label: "Focus", value: focus },
        { label: "Level", value: level },
        { label: "Context", value: context },
        { label: "Recent topics (newest first, for reference)", value: recent },
        {
          label: "Already covered",
          value: topicsUnder.slice(0, COVERED_LIMIT).map((item) => item.title).filter(Boolean).join("\n"),
        },
        { label: "Request ID", value: globalThis.crypto.randomUUID() },
        { label: "Seed", value: newSeed("topic") },
        { label: "Custom instructions", value: customInstructions },
      ],
      schema: topicOfTheDaySchema,
      toolName: "pick_topic_of_the_day",
      toolDescription: "Return the topic of the day with its explanation, example, and a small task for today.",
      temperature: TEMPERATURE,
    });
    if (!llmResult.ok) return { ok: false, error: llmResult.error };

    const topic: SavedTopic = {
      ...normalizeTopicOfTheDay(llmResult.data, date),
      id: newId("topic"),
      broadId: broad.id,
      focus: focus ?? "",
      level,
      createdAt: Date.now(),
      masterSubjectId: subjectId,
    };

    await changeTopicLibraryFor(identity.username, (current) => {
      if (!findBroadTopic(current, broad.id)) throw new Error("Broader topic not found.");
      return addTopic(current, topic);
    });
    // Mirror the topic into the master subject's Learning Tasks list.
    await addTopicToLearningList(identity.username, topic, subject);
    await addTopicToGeneralTasks(identity.username, topic, subject, masterSubjectName);
    return { ok: true, data: topic };
  } catch (error) {
    return failure(error);
  }
}

/** Marks a topic's daily task done or not done. The timestamp is set on the server. */
export async function setTopicDoneAction(topicId: string, done: boolean): Promise<ActionResult<TopicLibrary>> {
  try {
    const identity = await getCurrentIdentity();
    const data = await changeTopicLibraryFor(identity.username, (current) => {
      if (!current.topics.some((topic) => topic.id === topicId)) throw new Error("Topic not found.");
      return setTopicDone(current, topicId, done ? Date.now() : undefined);
    });
    await setTopicTaskDone(identity.username, topicId, done);
    await setTopicGeneralTaskDone(identity.username, topicId, done);
    await recordLearning(identity.username, `topic:${topicId}`, "Topic of the day", done);
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}

/** Changes only the focus text of a saved topic. The content stays as the model wrote it. */
export async function updateTopicFocusAction(topicId: string, focus: string): Promise<ActionResult<TopicLibrary>> {
  try {
    const identity = await getCurrentIdentity();
    const trimmed = optionalText(focus, "Focus", TOPIC_OF_THE_DAY_LIMITS.focus) ?? "";
    const data = await changeTopicLibraryFor(identity.username, (current) => {
      if (!current.topics.some((topic) => topic.id === topicId)) throw new Error("Topic not found.");
      return setTopicFocus(current, topicId, trimmed);
    });
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}

/** The active master subject's library. Used when the learner switches subject. */
export async function loadTopicLibraryAction(): Promise<ActionResult<TopicLibrary>> {
  try {
    const identity = await getCurrentIdentity();
    return { ok: true, data: await loadTopicLibraryFor(identity.username) };
  } catch (error) {
    return failure(error);
  }
}

/** The active master subject's name, or "" when none can be read. Used as context for the model. */
async function activeSubjectName(username: string): Promise<string> {
  return (await getMasterSubjectScope(username)).subject?.name ?? "";
}

export async function addBroadTopicAction(name: string): Promise<ActionResult<TopicLibrary>> {
  try {
    const identity = await getCurrentIdentity();
    const trimmed = requireText(name, "Broader topic", TOPIC_OF_THE_DAY_LIMITS.broadTopic);
    const subjectId = await requireActiveSubjectId(identity.username);
    // The model call runs before the save, so the library lock is not held during it. If it fails, the topic is still added.
    const persona = await generateBroadPersona(await activeSubjectName(identity.username), trimmed);
    const data = await changeTopicLibraryFor(identity.username, (current) => addBroadTopic(current, trimmed, subjectId, persona));
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}

export async function renameBroadTopicAction(id: string, name: string): Promise<ActionResult<TopicLibrary>> {
  try {
    const identity = await getCurrentIdentity();
    const trimmed = requireText(name, "Broader topic", TOPIC_OF_THE_DAY_LIMITS.broadTopic);
    const data = await changeTopicLibraryFor(identity.username, (current) => {
      if (!findBroadTopic(current, id)) throw new Error("Broader topic not found.");
      return renameBroadTopic(current, id, trimmed);
    });
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}

/** Removes the broader topic and every topic saved under it. */
export async function deleteBroadTopicAction(id: string): Promise<ActionResult<TopicLibrary>> {
  try {
    const identity = await getCurrentIdentity();
    const data = await changeTopicLibraryFor(identity.username, (current) => deleteBroadTopic(current, id));
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteTopicsAction(ids: string[]): Promise<ActionResult<TopicLibrary>> {
  try {
    if (!idsSchema.safeParse(ids).success) return { ok: false, error: "Select at least one topic." };
    const identity = await getCurrentIdentity();
    const data = await changeTopicLibraryFor(identity.username, (current) => deleteTopics(current, ids));
    await removeTopicTasks(identity.username, ids);
    await removeTopicGeneralTasks(identity.username, ids);
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}
