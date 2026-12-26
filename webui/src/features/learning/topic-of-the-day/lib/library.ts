// src/features/learning/topic-of-the-day/lib/library.ts
/**
 * Pure helpers for the topic library: reading a stored value safely, and changing broader topics
 * and topics. Each change returns a new library and leaves the input unchanged.
 * Safe for client and server code (no server-only imports).
 */
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { BroadPersona, BroadTopic, SavedTopic, TopicLibrary } from "../types";
import { normalizeTopicOfTheDay } from "./normalize";
import { isRecord, listOf, textOf } from "./text";

export const EMPTY_TOPIC_LIBRARY: TopicLibrary = { broadTopics: [], topics: [] };

export function newId(prefix: string): string {
  return `${prefix}-${globalThis.crypto.randomUUID()}`;
}

/** Keeps only well-formed broader topics and topics, so a damaged saved value never breaks the screens. */
export function sanitizeLibrary(raw: unknown): TopicLibrary {
  if (!isRecord(raw)) return EMPTY_TOPIC_LIBRARY;

  const broadTopics = listOf(raw.broadTopics).flatMap((item): BroadTopic[] => {
    if (!isRecord(item)) return [];
    const id = textOf(item.id);
    const name = textOf(item.name);
    const persona = textOf(item.persona);
    const systemPrompt = textOf(item.systemPrompt);
    return id && name
      ? [{ id, name, ...subjectTag(item), ...(persona ? { persona } : {}), ...(systemPrompt ? { systemPrompt } : {}) }]
      : [];
  });

  const topics = listOf(raw.topics).flatMap((item): SavedTopic[] => {
    if (!isRecord(item)) return [];
    const id = textOf(item.id);
    const broadId = textOf(item.broadId);
    if (!id || !broadId) return [];
    const content = normalizeTopicOfTheDay(item, textOf(item.date));
    const createdAt = typeof item.createdAt === "number" ? item.createdAt : 0;
    const level = textOf(item.level);
    const doneAt = typeof item.doneAt === "number" ? item.doneAt : undefined;
    return [
      {
        ...content,
        id,
        broadId,
        focus: textOf(item.focus),
        createdAt,
        ...subjectTag(item),
        ...(level ? { level } : {}),
        ...(doneAt !== undefined ? { doneAt } : {}),
      },
    ];
  });

  return { broadTopics, topics };
}

/** Keeps the master subject tag when a stored record has one. */
function subjectTag(item: Record<string, unknown>): { masterSubjectId?: string } {
  const masterSubjectId = textOf(item.masterSubjectId);
  return masterSubjectId ? { masterSubjectId } : {};
}

/** Only the broader topics and topics that belong to the scope (the active master subject). */
export function scopeLibrary(library: TopicLibrary, scope: MasterSubjectScope): TopicLibrary {
  return {
    broadTopics: library.broadTopics.filter((broad) => inMasterSubjectScope(broad, scope)),
    topics: library.topics.filter((topic) => inMasterSubjectScope(topic, scope)),
  };
}

/**
 * Puts back the records outside the scope unchanged, so a change made under one subject
 * never drops another subject's data.
 */
export function keepOutOfScope(full: TopicLibrary, next: TopicLibrary, scope: MasterSubjectScope): TopicLibrary {
  return {
    broadTopics: [...full.broadTopics.filter((broad) => !inMasterSubjectScope(broad, scope)), ...next.broadTopics],
    topics: [...full.topics.filter((topic) => !inMasterSubjectScope(topic, scope)), ...next.topics],
  };
}

export function findBroadTopic(library: TopicLibrary, id: string | undefined): BroadTopic | undefined {
  return id ? library.broadTopics.find((broad) => broad.id === id) : undefined;
}

/** Topics under one broader topic, newest first. */
export function topicsFor(library: TopicLibrary, broadId: string): SavedTopic[] {
  return library.topics.filter((topic) => topic.broadId === broadId).sort((a, b) => b.createdAt - a.createdAt);
}

/** How many of these topics have today's task marked done. */
export function countDone(topics: SavedTopic[]): number {
  return topics.filter((topic) => topic.doneAt !== undefined).length;
}

/** The newest topic under a broader topic whose date is `today`, if there is one. */
export function todayTopicFor(library: TopicLibrary, broadId: string, today: string): SavedTopic | undefined {
  return topicsFor(library, broadId).find((topic) => topic.date === today);
}

export function setTopicDone(library: TopicLibrary, id: string, doneAt: number | undefined): TopicLibrary {
  return {
    ...library,
    topics: library.topics.map((topic) => {
      if (topic.id !== id) return topic;
      const next: SavedTopic = { ...topic };
      if (doneAt === undefined) delete next.doneAt;
      else next.doneAt = doneAt;
      return next;
    }),
  };
}

export function setTopicFocus(library: TopicLibrary, id: string, focus: string): TopicLibrary {
  return {
    ...library,
    topics: library.topics.map((topic) => (topic.id === id ? { ...topic, focus } : topic)),
  };
}

export function addBroadTopic(library: TopicLibrary, name: string, masterSubjectId: string, persona?: BroadPersona | null): TopicLibrary {
  const broad: BroadTopic = { id: newId("broad"), name, masterSubjectId, ...(persona ?? {}) };
  return { ...library, broadTopics: [...library.broadTopics, broad] };
}

/**
 * Renames a broader topic. The persona was written for the old name, so it is cleared and
 * written again the next time a topic is generated under it.
 */
export function renameBroadTopic(library: TopicLibrary, id: string, name: string): TopicLibrary {
  return {
    ...library,
    broadTopics: library.broadTopics.map((broad) =>
      broad.id === id ? { ...broad, name, persona: undefined, systemPrompt: undefined } : broad,
    ),
  };
}

export function setBroadPersona(library: TopicLibrary, id: string, persona: BroadPersona): TopicLibrary {
  return {
    ...library,
    broadTopics: library.broadTopics.map((broad) => (broad.id === id ? { ...broad, ...persona } : broad)),
  };
}

/** Removes the broader topic and every topic saved under it. */
export function deleteBroadTopic(library: TopicLibrary, id: string): TopicLibrary {
  return {
    broadTopics: library.broadTopics.filter((broad) => broad.id !== id),
    topics: library.topics.filter((topic) => topic.broadId !== id),
  };
}

export function addTopic(library: TopicLibrary, topic: SavedTopic): TopicLibrary {
  return { ...library, topics: [...library.topics, topic] };
}

export function deleteTopics(library: TopicLibrary, ids: string[]): TopicLibrary {
  const removed = new Set(ids);
  return { ...library, topics: library.topics.filter((topic) => !removed.has(topic.id)) };
}
