import { z } from "zod";
import { toParetoInput } from "@/features/learning/pareto-topics/lib/input";
import { toParetoResult } from "@/features/learning/pareto-topics/lib/normalise";
import { changeParetoListsFor, loadParetoListsFor } from "@/features/learning/pareto-topics/lib/store";
import { listRoadmaps } from "@/features/learning/roadmap/lib/db";
import { summarizeLearned } from "@/features/learning/subtopic-lister/lib/learned";
import { dailyDate } from "@/features/learning/topic-of-the-day/lib/daily";
import { addBroadTopic, addTopic, newId } from "@/features/learning/topic-of-the-day/lib/library";
import { normalizeTopicOfTheDay } from "@/features/learning/topic-of-the-day/lib/normalize";
import { changeTopicLibraryFor, loadTopicLibraryFor } from "@/features/learning/topic-of-the-day/lib/store";
import { TOPIC_OF_THE_DAY_LIMITS } from "@/features/learning/topic-of-the-day/options";
import { changeTopicsFor, loadTopicsFor } from "@/features/learning/topic-suggestions/lib/store";
import { appendTopics } from "@/features/learning/topic-suggestions/lib/topics";
import { TOPIC_LIMITS } from "@/features/learning/topic-suggestions/options";
import { readTool, writeTool } from "../../define";
import type { PrebuiltAgent, PrebuiltContext } from "../../types";
import { keyOf, lines, now, readScope, short, subjectInfo, writeScope } from "./shared";

function tools({ username }: PrebuiltContext) {
  return {
    topics_saved_list: readTool({
      id: "topics_saved_list",
      description: "The saved topic suggestion list.",
      input: z.object({}),
      run: async () => {
        const scope = await readScope(username);
        const topics = await loadTopicsFor(username, scope);
        return {
          ...subjectInfo(scope),
          total: topics.length,
          topics: topics.slice(-50).map((t) => ({ id: t.id, name: t.topicName, done: t.done, reason: short(t.reason, 150) })),
        };
      },
    }),
    topics_save: writeTool({
      id: "topics_save",
      description: "Add topics to the saved topic list. Names already there are skipped.",
      input: z.object({
        topics: z.array(z.object({ topicName: z.string().min(1).max(200), reason: z.string().max(TOPIC_LIMITS.reason) })).min(1).max(10),
      }),
      run: async ({ topics }) => {
        let added = 0;
        await changeTopicsFor(username, await writeScope(username), (current) => {
          const picks = topics.map((t) => ({ topicName: t.topicName.trim(), reason: t.reason.trim() })).filter((t) => t.topicName);
          const result = appendTopics(current, picks, { now: now(), newId: () => crypto.randomUUID() });
          added = result.added;
          return result.topics;
        });
        return { message: added ? `Saved ${added} topic(s).` : "Those topics are already saved.", link: "/learning/topic-suggestions" };
      },
    }),
    topics_set_done: writeTool({
      id: "topics_set_done",
      description: "Tick or untick saved topics.",
      input: z.object({ topicIds: z.array(z.string()).min(1).max(50).describe("Ids from topics_saved_list"), done: z.boolean() }),
      run: async ({ topicIds, done }) => {
        const ids = new Set(topicIds);
        let hit = 0;
        await changeTopicsFor(username, await writeScope(username), (current) => {
          hit = current.filter((t) => ids.has(t.id)).length;
          if (hit === 0) throw new Error("None of those topics are on your list.");
          return current.map((t) => (ids.has(t.id) ? { ...t, done } : t));
        });
        return { message: `Marked ${hit} topic(s) ${done ? "done" : "open"}.`, link: "/learning/topic-suggestions" };
      },
    }),
    topics_daily_list: readTool({
      id: "topics_daily_list",
      description: "Topic of the Day: the broader topics and recent daily topics.",
      input: z.object({}),
      run: async () => {
        const scope = await readScope(username);
        const library = await loadTopicLibraryFor(username);
        return {
          ...subjectInfo(scope),
          broadTopics: library.broadTopics.map((b) => ({ id: b.id, name: b.name })),
          recent: [...library.topics]
            .sort((a, b) => b.createdAt - a.createdAt)
            .slice(0, 30)
            .map((t) => ({ id: t.id, broadId: t.broadId, date: t.date, title: t.title, done: t.doneAt !== undefined })),
        };
      },
    }),
    topics_daily_save: writeTool({
      id: "topics_daily_save",
      description: "Save a topic of the day under a broader topic (created if new).",
      input: z.object({
        broadTopic: z.string().min(1).max(TOPIC_OF_THE_DAY_LIMITS.broadTopic).describe("Broader topic name"),
        level: z.string().max(TOPIC_OF_THE_DAY_LIMITS.level),
        title: z.string().min(1).max(200),
        whyItMatters: z.string().max(1000),
        keyIdeas: z.array(z.string().max(300)).min(1),
        explanation: z.string().min(1).max(6000),
        workedExample: z.string().max(3000),
        starterQuestion: z.string().max(500),
        tryToday: z.string().max(1000),
      }),
      run: async ({ broadTopic, level, ...content }) => {
        const scope = await writeScope(username);
        let link = "/learning/topic-of-the-day";
        await changeTopicLibraryFor(username, (current) => {
          let library = current;
          let broad = library.broadTopics.find((b) => keyOf(b.name) === keyOf(broadTopic));
          if (!broad) {
            library = addBroadTopic(library, broadTopic.trim(), scope.activeId);
            broad = library.broadTopics[library.broadTopics.length - 1];
          }
          const id = newId("topic");
          link = `/learning/topic-of-the-day/${broad.id}/${id}`;
          return addTopic(library, {
            ...normalizeTopicOfTheDay({ ...content, keyIdeas: lines(content.keyIdeas) }, dailyDate(new Date())),
            id,
            broadId: broad.id,
            focus: "",
            level,
            createdAt: Date.now(),
            masterSubjectId: scope.activeId,
          });
        });
        return { message: `Saved today's topic "${content.title}".`, link };
      },
    }),
    topics_pareto_list: readTool({
      id: "topics_pareto_list",
      description: "Saved 80/20 (Pareto) topic lists, newest first.",
      input: z.object({}),
      run: async () => {
        const scope = await readScope(username);
        const lists = await loadParetoListsFor(username, scope);
        return {
          ...subjectInfo(scope),
          lists: lists.slice(0, 8).map((l) => ({
            id: l.id,
            field: l.form.field,
            goal: l.form.goal,
            level: l.form.level,
            topics: l.result.topics.map((t) => ({ title: t.title, ticked: t.kept, workShare: t.workShare })),
          })),
        };
      },
    }),
    topics_pareto_save: writeTool({
      id: "topics_pareto_save",
      description: "Save a new 80/20 list: the few topics covering most of a field, most important first.",
      input: z.object({
        field: z.string().min(1).max(200),
        goal: z.string().min(1).max(200),
        level: z.string().min(1).max(100).describe("beginner, intermediate, advanced, or own words"),
        topics: z
          .array(z.object({ title: z.string().min(1).max(200), why: z.string().max(500), keyIdeas: z.array(z.string().max(300)), workShare: z.number().min(0).max(100).optional() }))
          .min(1)
          .max(8),
        skipForNow: z.array(z.string().max(200)).optional(),
        coachNote: z.string().max(1000).optional(),
      }),
      run: async (input) => {
        const scope = await writeScope(username);
        const form = { field: input.field.trim(), goal: input.goal.trim(), level: input.level.trim(), instructions: "" };
        toParetoInput(form);
        const result = toParetoResult(input);
        const id = crypto.randomUUID();
        const stamp = now();
        await changeParetoListsFor(username, scope, (current) => [
          { id, form, result, createdAt: stamp, updatedAt: stamp, masterSubjectId: scope.activeId },
          ...current,
        ]);
        return { message: `Saved an 80/20 list for ${form.field}.`, link: `/learning/pareto-topics/${id}` };
      },
    }),
    topics_learned: readTool({
      id: "topics_learned",
      description: "What the learner has ticked done on their roadmaps, by subject. Use it to suggest next subtopics.",
      input: z.object({}),
      run: async () => {
        const scope = await readScope(username);
        const learned = summarizeLearned(await listRoadmaps(username, scope));
        return { ...subjectInfo(scope), learned: learned.slice(0, 15).map((l) => ({ subject: l.subject, items: l.items.slice(-40) })) };
      },
    }),
  };
}

export const topicScout: PrebuiltAgent = {
  id: "builtin-topic-scout",
  name: "Topic Scout",
  description: "Finds what to learn next: new topics, a topic of the day, 80/20 lists.",
  category: "Learning",
  instructions: `You help the learner choose what to learn next. Before suggesting, check what they already saved or finished, and do not repeat it.
- New topics: 2 to 3, each with a reason.
- Topic of the day: one narrow topic with why it matters, key ideas, an explanation, a worked example, a question and a small task.
- 80/20 list: 3 to 8 core topics, most important first. Shares of work are rough estimates; say so.
- Subtopics: order from foundational to advanced; save the ones they want with topics_save.
Save only what they pick. Each save needs approval.`,
  starters: ["Suggest what I should learn next", "Give me a topic of the day about databases", "80/20 topics for data analysis", "What subtopics follow what I have finished?"],
  tools,
};
