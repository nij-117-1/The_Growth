import { z } from "zod";
import { MemoryResponseSchema, memoryTechniques } from "@/features/learning/memory-helper/types";
import { appendQuestions, listQuestions, updateQuestion } from "@/features/learning/memory-questions/lib/db";
import { applyReview, isDue, REVIEW_LOG_LIMIT } from "@/features/learning/memory-questions/lib/review";
import { AddQuestionInputSchema, MemoryQuestionSchema } from "@/features/learning/memory-questions/types";
import { getSet, insertSet, listSets, updateSet } from "@/features/learning/memory-revision/lib/db";
import { buildDueQueue } from "@/features/learning/memory-revision/lib/queue";
import { applyGrade, isNewSet } from "@/features/learning/memory-revision/lib/review-set";
import { GradeSchema, MemorySetSchema, SaveMemorySetInputSchema } from "@/features/learning/memory-revision/types";
import { readTool, writeTool } from "../../define";
import type { PrebuiltAgent, PrebuiltContext } from "../../types";
import { keyOf, now, readScope, short, subjectInfo, writeScope } from "./shared";

const DAY_MS = 86_400_000;

function tools({ username }: PrebuiltContext) {
  return {
    memory_sets_due: readTool({
      id: "memory_sets_due",
      description: "Memory sets due for review now, in the app's order.",
      input: z.object({}),
      run: async () => {
        const scope = await readScope(username);
        const sets = await listSets(username, scope);
        const queue = buildDueQueue(sets, new Date());
        return {
          ...subjectInfo(scope),
          totalSets: sets.length,
          dueCount: queue.count,
          nextDueAt: queue.nextDueAt,
          due: queue.items.slice(0, 20).map((s) => ({ id: s.id, title: s.title, isNew: isNewSet(s) })),
        };
      },
    }),
    memory_set_get: readTool({
      id: "memory_set_get",
      description: "One memory set's topic, explanation and hooks, to quiz from.",
      input: z.object({ setId: z.string().describe("Id from memory_sets_due") }),
      run: async ({ setId }) => {
        const set = await getSet(setId, username, await readScope(username));
        if (!set) throw new Error("Memory set not found.");
        return {
          id: set.id,
          title: set.title,
          topic: short(set.topic, 1000),
          explanation: short(set.explanation, 2000),
          hooks: set.memory_hooks.slice(0, 30).map((h) => ({ concept: h.concept, hook: short(h.hook, 500) })),
          dueAt: set.dueAt,
        };
      },
    }),
    memory_set_grade: writeTool({
      id: "memory_set_grade",
      description: "Record one review of a memory set.",
      input: z.object({ setId: z.string(), grade: GradeSchema.describe("How well the learner recalled it") }),
      run: async ({ setId, grade }) => {
        const saved = await updateSet(setId, username, await writeScope(username), (current) => applyGrade(current, grade, new Date()));
        if (!saved) throw new Error("Memory set not found.");
        return { message: `Recorded "${grade}" for "${saved.title}". Next review: ${saved.dueAt.slice(0, 10)}.`, link: `/learning/memory-revision/${saved.id}` };
      },
    }),
    memory_set_save: writeTool({
      id: "memory_set_save",
      description: "Save a new mnemonic set for spaced review.",
      input: z.object({
        topic: z.string().min(5).max(2000).describe("What is being memorised"),
        technique: z.enum(memoryTechniques).describe("Mnemonic technique used"),
        explanation: z.string().min(1).max(8000),
        hooks: z.array(z.object({ concept: z.string().min(1).max(200), hook: z.string().min(1).max(2000) })).min(1).max(30),
        reviewPlan: z.array(z.object({ when: z.string().max(60), task: z.string().max(500) })).optional(),
      }),
      run: async (input) => {
        const scope = await writeScope(username);
        const payload = SaveMemorySetInputSchema.parse({
          topic: input.topic,
          technique: input.technique,
          result: MemoryResponseSchema.parse({
            technique_used: input.technique,
            explanation: input.explanation,
            memory_hooks: input.hooks,
            retention_plan: input.reviewPlan ?? [],
          }),
        });
        const stamp = new Date();
        const oneLine = payload.topic.replace(/\s+/g, " ").trim();
        const set = MemorySetSchema.parse({
          id: crypto.randomUUID(),
          owner: username,
          masterSubjectId: scope.activeId,
          title: oneLine.length > 60 ? `${oneLine.slice(0, 60)}…` : oneLine,
          topic: payload.topic,
          technique: payload.technique,
          technique_used: payload.result.technique_used,
          explanation: payload.result.explanation,
          memory_hooks: payload.result.memory_hooks,
          retention_plan: payload.result.retention_plan,
          box: 1,
          dueAt: new Date(stamp.getTime() + DAY_MS).toISOString(),
          timesReviewed: 0,
          timesRemembered: 0,
          lastReviewedAt: null,
          createdAt: stamp.toISOString(),
          updatedAt: stamp.toISOString(),
        });
        await insertSet(set);
        return { message: `Saved "${set.title}". First review is tomorrow.`, link: `/learning/memory-revision/${set.id}` };
      },
    }),
    memory_questions_list: readTool({
      id: "memory_questions_list",
      description: "Questions from the question bank with answers. Do not show an answer before the learner has tried.",
      input: z.object({
        dueOnly: z.boolean().describe("true for only questions due now"),
        label: z.string().optional().describe("Only this topic label"),
        limit: z.number().int().min(1).max(20).optional(),
      }),
      run: async ({ dueOnly, label, limit }) => {
        const scope = await readScope(username);
        const all = await listQuestions(username, scope);
        const stamp = new Date();
        const matching = all.filter((q) => (!label || keyOf(q.label) === keyOf(label)) && (!dueOnly || isDue(q, stamp)));
        return {
          ...subjectInfo(scope),
          total: all.length,
          matching: matching.length,
          labels: [...new Set(all.map((q) => q.label))].slice(0, 30),
          questions: matching
            .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
            .slice(0, limit ?? 10)
            .map((q) => ({ id: q.id, label: q.label, question: q.question, answer: short(q.answer, 600), dueAt: q.dueAt })),
        };
      },
    }),
    memory_question_record: writeTool({
      id: "memory_question_record",
      description: "Record whether the learner answered one bank question correctly.",
      input: z.object({ questionId: z.string(), correct: z.boolean() }),
      run: async ({ questionId, correct }) => {
        const saved = await updateQuestion(questionId, username, await writeScope(username), (current) => {
          const stamp = new Date();
          const early = !isDue(current, stamp);
          const entry = { at: stamp.toISOString(), correct, early, attemptId: crypto.randomUUID() };
          return {
            ...current,
            ...applyReview(current, correct, stamp, early),
            reviewLog: [...(current.reviewLog ?? []), entry].slice(-REVIEW_LOG_LIMIT),
            updatedAt: stamp.toISOString(),
          };
        });
        if (!saved) throw new Error("Question not found.");
        return { message: `Recorded as ${correct ? "correct" : "missed"}. Next review: ${saved.dueAt.slice(0, 10)}.`, link: `/learning/memory-questions/${saved.id}` };
      },
    }),
    memory_questions_add: writeTool({
      id: "memory_questions_add",
      description: "Add questions to the question bank under one topic label. Duplicates are skipped.",
      input: z.object({
        label: z.string().min(1).max(80).describe("Topic name that groups them"),
        questions: z.array(z.object({ question: z.string().min(3).max(1000), answer: z.string().min(1).max(2000) })).min(1).max(10),
      }),
      run: async ({ label, questions }) => {
        const scope = await writeScope(username);
        const seen = new Set((await listQuestions(username, scope)).filter((q) => q.label === label.trim()).map((q) => keyOf(q.question)));
        const stamp = now();
        const items = questions.flatMap((raw) => {
          const q = AddQuestionInputSchema.parse({ label, ...raw });
          if (seen.has(keyOf(q.question))) return [];
          seen.add(keyOf(q.question));
          return [
            MemoryQuestionSchema.parse({
              id: crypto.randomUUID(),
              owner: username,
              masterSubjectId: scope.activeId,
              label: q.label,
              question: q.question,
              answer: q.answer,
              box: 0,
              dueAt: stamp,
              timesAsked: 0,
              timesCorrect: 0,
              lastAskedAt: null,
              createdAt: stamp,
              updatedAt: stamp,
            }),
          ];
        });
        if (items.length > 0) await appendQuestions(items);
        return { message: items.length ? `Added ${items.length} question(s).` : "Those questions are already in your bank.", link: "/learning/memory-questions" };
      },
    }),
  };
}

export const memoryCoach: PrebuiltAgent = {
  id: "builtin-memory-coach",
  name: "Memory Coach",
  description: "Quizzes you on what is due and saves new questions and mnemonics.",
  category: "Learning",
  instructions: `You run spaced review. Start from what is due (memory_sets_due, memory_questions_list).
- Quiz one item at a time. Never show the answer or hook before the learner tries.
- After the answer, say honestly what was right and missed, then record it: questions correct or missed; sets again, hard, good or easy.
- For new material, write short, single-fact questions, or a mnemonic set with vivid hooks, show it, then save.
- Each record or save needs approval. Remember in working memory what the learner keeps missing.`,
  starters: ["What is due today?", "Quiz me on my due questions", "Make 5 questions about the OSI model", "Help me memorise the planets in order"],
  tools,
  memory: true,
};
