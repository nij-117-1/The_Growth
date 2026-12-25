import { z } from "zod";
import { appendTasks, normalizeList } from "@/features/learning/learning-tasks/lib/learning-tasks";
import { readTaskList, updateTaskList } from "@/features/learning/learning-tasks/lib/store";
import { changeRoadmap, getRoadmap, insertRoadmap, listRoadmaps } from "@/features/learning/roadmap/lib/db";
import { computeProgress, nextOpenTitle } from "@/features/learning/roadmap/lib/progress";
import { MAX_ROADMAP_NODES, RoadmapSchema, type RoadmapSubtopic } from "@/features/learning/roadmap/types";
import { readWhatToDoNowDraft, writeWhatToDoNowDraft } from "@/features/learning/what-to-do-now/lib/store";
import { formatDateTime } from "@/features/learning/what-to-do-now/lib/validate";
import { CARD_RULE, cardTools } from "../../cards";
import { readTool, writeTool } from "../../define";
import type { PrebuiltAgent, PrebuiltContext } from "../../types";
import { lines, now, readScope, short, subjectInfo, writeScope } from "./shared";

const MAX_POINTS_SHOWN = 120;

/** Flat list of a roadmap's points, each with its depth and id. */
function points(nodes: RoadmapSubtopic[], depth = 0, out: { id: string; title: string; done: boolean; depth: number }[] = []) {
  for (const node of nodes) {
    out.push({ id: node.id, title: short(node.title, 150), done: node.done, depth });
    points(node.subtopics, depth + 1, out);
  }
  return out;
}

function setDone(nodes: RoadmapSubtopic[], ids: Set<string>, done: boolean, hit: string[]): RoadmapSubtopic[] {
  return nodes.map((node) => {
    if (ids.has(node.id)) hit.push(node.title);
    return { ...node, done: ids.has(node.id) ? done : node.done, subtopics: setDone(node.subtopics, ids, done, hit) };
  });
}

function tools({ username }: PrebuiltContext) {
  return {
    study_roadmaps_list: readTool({
      id: "study_roadmaps_list",
      description: "List the learner's roadmaps with progress and the next open point.",
      input: z.object({}),
      run: async () => {
        const scope = await readScope(username);
        const roadmaps = await listRoadmaps(username, scope);
        return {
          ...subjectInfo(scope),
          roadmaps: roadmaps.slice(0, 20).map((r) => ({
            id: r.id,
            subject: r.subject,
            level: `${r.start_level} to ${r.target_level}`,
            progress: computeProgress(r),
            nextOpen: nextOpenTitle(r),
          })),
        };
      },
    }),
    study_roadmap_get: readTool({
      id: "study_roadmap_get",
      description: "One roadmap's points (with ids and done state).",
      input: z.object({ roadmapId: z.string().describe("Id from study_roadmaps_list") }),
      run: async ({ roadmapId }) => {
        const roadmap = await getRoadmap(roadmapId, username, await readScope(username));
        if (!roadmap) throw new Error("Roadmap not found.");
        const all = points(roadmap.main_topics);
        return { id: roadmap.id, subject: roadmap.subject, points: all.slice(0, MAX_POINTS_SHOWN), more: Math.max(0, all.length - MAX_POINTS_SHOWN) };
      },
    }),
    study_roadmap_create: writeTool({
      id: "study_roadmap_create",
      description: "Save a new roadmap you have designed, in learning order.",
      input: z.object({
        subject: z.string().min(1).max(200).describe("What the roadmap teaches"),
        startLevel: z.string().min(1).max(100).describe("Where the learner is now, for example Beginner"),
        targetLevel: z.string().min(1).max(100).describe("Level to reach"),
        topics: z
          .array(
            z.object({
              title: z.string().min(1).max(200).describe("Main point"),
              subtopics: z.array(z.string().max(200)).optional().describe("Smaller points under it"),
            }),
          )
          .min(1)
          .max(20),
      }),
      run: async ({ subject, startLevel, targetLevel, topics }) => {
        const scope = await writeScope(username);
        const node = (title: string): RoadmapSubtopic => ({ id: crypto.randomUUID(), title: title.trim(), done: false, subtopics: [] });
        const main = topics.map((t) => ({ ...node(t.title), subtopics: lines(t.subtopics, 200).map(node) }));
        if (points(main).length > MAX_ROADMAP_NODES) throw new Error(`A roadmap holds up to ${MAX_ROADMAP_NODES} points.`);
        const stamp = now();
        const roadmap = RoadmapSchema.parse({
          id: crypto.randomUUID(),
          owner: username,
          masterSubjectId: scope.activeId,
          subject: subject.trim(),
          start_level: startLevel.trim(),
          target_level: targetLevel.trim(),
          mode: "detailed",
          persona_style: "industry expert",
          user_instructions: "",
          persona: "",
          main_topics: main,
          createdAt: stamp,
          updatedAt: stamp,
        });
        await insertRoadmap(roadmap);
        return { message: `Saved the roadmap "${roadmap.subject}" with ${points(main).length} points.`, link: `/learning/roadmap/${roadmap.id}` };
      },
    }),
    study_roadmap_set_done: writeTool({
      id: "study_roadmap_set_done",
      description: "Tick or untick points on a roadmap.",
      input: z.object({
        roadmapId: z.string(),
        pointIds: z.array(z.string()).min(1).max(50).describe("Point ids from study_roadmap_get"),
        done: z.boolean(),
      }),
      run: async ({ roadmapId, pointIds, done }) => {
        const saved = await changeRoadmap(roadmapId, username, await writeScope(username), (current) => {
          const hit: string[] = [];
          const main_topics = setDone(current.main_topics, new Set(pointIds), done, hit) as typeof current.main_topics;
          if (hit.length === 0) throw new Error("None of those points are on this roadmap.");
          return { next: { ...current, main_topics, updatedAt: now() }, result: hit };
        });
        if (!saved) throw new Error("Roadmap not found.");
        return { message: `Marked ${saved.result.length} point(s) ${done ? "done" : "not done"}.`, link: `/learning/roadmap/${roadmapId}` };
      },
    }),
    study_tasks_list: readTool({
      id: "study_tasks_list",
      description: "The saved learning task list, open tasks first.",
      input: z.object({}),
      run: async () => {
        const scope = await readScope(username);
        const tasks = (await readTaskList(username, scope)).sort((a, b) => Number(a.done) - Number(b.done));
        return {
          ...subjectInfo(scope),
          total: tasks.length,
          tasks: tasks.slice(0, 40).map((t) => ({ id: t.id, title: t.title, done: t.done, estimatedHours: t.estimatedHours, description: short(t.description) })),
        };
      },
    }),
    study_tasks_add: writeTool({
      id: "study_tasks_add",
      description: "Add tasks to the learning task list. Titles already there are skipped.",
      input: z.object({
        tasks: z
          .array(
            z.object({
              title: z.string().min(1).max(200),
              description: z.string().max(2000),
              difficulty: z.string().max(40).optional().describe("Easy, Medium or Hard"),
              estimatedHours: z.number().min(0).max(1000).optional(),
              learningOutcomes: z.array(z.string().max(300)).optional(),
            }),
          )
          .min(1)
          .max(10),
      }),
      run: async ({ tasks }) => {
        const scope = await writeScope(username);
        const candidates = normalizeList(
          tasks.map((t) => ({ ...t, title: t.title.trim(), difficulty: t.difficulty ?? "", learningOutcomes: lines(t.learningOutcomes), estimatedHours: t.estimatedHours ?? null, id: "new" })),
        ).map(({ id: _id, done: _done, addedAt: _addedAt, ...task }) => task);
        let added = 0;
        await updateTaskList(username, scope, (current) => {
          const result = appendTasks(current, candidates, { now: now(), newId: () => crypto.randomUUID() });
          added = result.added;
          return result.tasks;
        });
        return { message: added ? `Added ${added} task(s).` : "Those tasks are already on your list.", link: "/learning/tasks" };
      },
    }),
    study_tasks_set_done: writeTool({
      id: "study_tasks_set_done",
      description: "Tick or untick learning tasks.",
      input: z.object({ taskIds: z.array(z.string()).min(1).max(40).describe("Ids from study_tasks_list"), done: z.boolean() }),
      run: async ({ taskIds, done }) => {
        const ids = new Set(taskIds);
        let hit = 0;
        await updateTaskList(username, await writeScope(username), (current) => {
          hit = current.filter((t) => ids.has(t.id)).length;
          if (hit === 0) throw new Error("None of those tasks are on your list.");
          return current.map((t) => (ids.has(t.id) ? { ...t, done } : t));
        });
        return { message: `Marked ${hit} task(s) ${done ? "done" : "open"}.`, link: "/learning/tasks" };
      },
    }),
    study_now_get: readTool({
      id: "study_now_get",
      description: "The What To Do Now goals, situation and last plan, plus the next open point of each roadmap.",
      input: z.object({}),
      run: async () => {
        const scope = await readScope(username);
        const [draft, roadmaps] = await Promise.all([readWhatToDoNowDraft(username), listRoadmaps(username, scope)]);
        return {
          ...subjectInfo(scope),
          goals: short(draft.form.goals, 1000),
          situation: short(draft.form.situation, 500),
          extraInfo: short(draft.form.extraInfo, 500),
          lastPlan: draft.result
            ? { generatedAt: draft.result.generatedAt, doNow: draft.result.doNow, avoid: draft.result.avoid, nextCheckpoint: draft.result.nextCheckpoint }
            : null,
          roadmapNext: roadmaps.flatMap((r) => {
            const next = nextOpenTitle(r);
            return next ? [`${r.subject}: ${next}`] : [];
          }).slice(0, 5),
        };
      },
    }),
    study_now_save: writeTool({
      id: "study_now_save",
      description: "Save goals and a short do-now plan to the What To Do Now page. Replaces the plan shown there.",
      input: z.object({
        goals: z.string().min(1).max(2000),
        situation: z.string().min(1).max(2000).describe("Time, energy and place right now"),
        timeContext: z.string().max(300).describe("One line about the time available"),
        doNow: z
          .array(z.object({ action: z.string().min(1).max(300), goal: z.string().max(300), reason: z.string().max(300), minutes: z.number().int().min(1).max(600).optional() }))
          .min(1)
          .max(3),
        avoid: z.array(z.string().max(300)).optional(),
        nextCheckpoint: z.string().max(300).optional(),
      }),
      run: async (input) => {
        await writeScope(username);
        const draft = await readWhatToDoNowDraft(username);
        const form = { ...draft.form, goals: input.goals, situation: input.situation };
        await writeWhatToDoNowDraft(username, {
          form,
          result: {
            timeContext: input.timeContext,
            doNow: input.doNow.map((item) => ({ ...item, minutes: item.minutes ?? null, done: false })),
            avoid: lines(input.avoid),
            nextCheckpoint: input.nextCheckpoint ?? "",
            generatedAt: now(),
            basis: { ...form, dateTime: form.dateTime || formatDateTime(new Date()) },
          },
        });
        return { message: `Saved your plan. Start with: ${input.doNow[0].action}`, link: "/learning/what-to-do-now" };
      },
    }),
  };
}

export const studyPlanner: PrebuiltAgent = {
  id: "builtin-study-planner",
  name: "Study Planner",
  description: "Builds roadmaps and tasks, and tells you what to do now.",
  category: "Learning",
  instructions: `You help the learner plan study and act on it. Read their roadmaps, tasks and goals before advising; do not guess what they have.
- "What should I do now?": use study_now_get and study_tasks_list, ask for time and energy if unknown, then give 1 to 3 concrete actions with minutes.
- New roadmap: ask for subject, current level and target if missing, show the outline with show_steps, then save it.
- ${CARD_RULE}
- Keep tasks small and checkable. Save or tick only what the learner wants. Each save needs their approval.`,
  starters: ["What should I do now? I have 30 minutes", "Make me a roadmap for learning SQL", "Show my open learning tasks", "Turn my next roadmap point into 3 tasks"],
  tools: (context) => ({ ...tools(context), ...cardTools("show_steps") }),
};
