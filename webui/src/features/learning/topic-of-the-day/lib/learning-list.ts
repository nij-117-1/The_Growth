// src/features/learning/topic-of-the-day/lib/learning-list.ts
/**
 * Keeps the Learning Tasks list (the master subject's task list) in step with Topic of the Day.
 * Each saved topic gets one task with a stable id, so saving or retrying can't add it twice.
 * Server-only: it writes the per-user learning-tasks store under the active master subject.
 */
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { updateTaskList } from "@/features/learning/learning-tasks/lib/store";
import type { LearningTask } from "@/features/learning/learning-tasks/types";
import type { SavedTopic } from "../types";

/** The task id for a topic. Fixed per topic, so a repeat add is a no-op. */
export function learningTaskIdFor(topicId: string): string {
  return `topic-of-the-day-${topicId}`;
}

/** Builds the task that mirrors one topic. Pure, so it can be tested without the store. */
export function taskForTopic(topic: SavedTopic, broadName: string): LearningTask {
  const focus = topic.focus ? ` Focus: ${topic.focus}.` : "";
  return {
    id: learningTaskIdFor(topic.id),
    title: topic.title || "Untitled topic",
    description: `Topic of the day under ${broadName}, ${topic.date}.${focus} Study it today, then mark it done in Topic of the Day.`,
    difficulty: topic.level ?? "",
    learningOutcomes: [],
    estimatedHours: null,
    done: topic.doneAt !== undefined,
    addedAt: new Date(topic.createdAt).toISOString(),
  };
}

/** Adds the topic's task to the active subject's list, unless it is already there. */
export async function addTopicToLearningList(username: string, topic: SavedTopic, broadName: string): Promise<void> {
  const scope = await getMasterSubjectScope(username);
  const task = taskForTopic(topic, broadName);
  await updateTaskList(username, scope, (current) =>
    current.some((item) => item.id === task.id) ? current : [...current, task],
  );
}

/** Ticks or unticks the topic's task so both lists show the same status. */
export async function setTopicTaskDone(username: string, topicId: string, done: boolean): Promise<void> {
  const scope = await getMasterSubjectScope(username);
  const id = learningTaskIdFor(topicId);
  await updateTaskList(username, scope, (current) => current.map((item) => (item.id === id ? { ...item, done } : item)));
}

/** Removes the tasks of deleted topics, so the learning list does not keep them. */
export async function removeTopicTasks(username: string, topicIds: string[]): Promise<void> {
  const scope = await getMasterSubjectScope(username);
  const ids = new Set(topicIds.map(learningTaskIdFor));
  await updateTaskList(username, scope, (current) => current.filter((item) => !ids.has(item.id)));
}
