// src/features/learning/memory/lib/memory.test.ts
/**
 * Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/memory/lib/memory.test.ts')"
 */
import assert from "node:assert/strict";
import { activeItemHref } from "../../../navigation/lib/nav-index";
import { activeMemoryTab, MEMORY_TABS } from "./tabs";
import { planToday, type TodayInput } from "./today";

const none: TodayInput = {
  setsDue: 0,
  setsTotal: 0,
  nextSetDueAt: null,
  questionsDue: 0,
  questionsTotal: 0,
  nextQuestionDueAt: null,
};

assert.equal(planToday(none).primary, "create");

const both = planToday({ ...none, setsDue: 2, setsTotal: 3, questionsDue: 4, questionsTotal: 4 });
assert.equal(both.primary, "review-sets");
assert.equal(both.secondary, "quiz");
assert.equal(both.totalDue, 6);
assert.equal(both.nextDueAt, null);

const quizOnly = planToday({ ...none, questionsDue: 1, questionsTotal: 1 });
assert.equal(quizOnly.primary, "quiz");
assert.equal(quizOnly.secondary, null);

const setsOnly = planToday({ ...none, setsDue: 1, setsTotal: 1 });
assert.equal(setsOnly.primary, "review-sets");
assert.equal(setsOnly.secondary, null);

const later = planToday({
  ...none,
  setsTotal: 1,
  nextSetDueAt: "2026-02-03T00:00:00.000Z",
  questionsTotal: 1,
  nextQuestionDueAt: "2026-02-02T00:00:00.000Z",
});
assert.equal(later.primary, "caught-up");
assert.equal(later.nextDueAt, "2026-02-02T00:00:00.000Z");
assert.equal(planToday({ ...none, setsTotal: 1, nextSetDueAt: "2026-02-03T00:00:00.000Z" }).nextDueAt, "2026-02-03T00:00:00.000Z");

for (const tab of MEMORY_TABS) assert.equal(activeMemoryTab(tab.href), tab.id);
assert.equal(activeMemoryTab("/learning/memory-quiz"), "today");
assert.equal(activeMemoryTab("/learning/memory-questions/abc"), "questions");
assert.equal(activeMemoryTab("/learning/memory-revision/abc"), "sets");

const nav = [{ href: "/learning/story-sayer" }, { href: "/learning/memory-revision", activePaths: ["/learning/memory-quiz"] }];
assert.equal(activeItemHref("/learning/memory-quiz", nav), "/learning/memory-revision");
assert.equal(activeItemHref("/learning/memory-revision/sets", nav), "/learning/memory-revision");
assert.equal(activeItemHref("/learning/other", nav), null);

console.log("memory app tests passed");
