/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/story-sayer/lib/threads-review.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { StoryThread } from "../types";
import { dueThreads, parseThreadTab } from "./threads";

function thread(id: string, dueAt: string): StoryThread {
  return {
    id,
    masterSubjectId: "subject-a",
    title: id,
    style: "Science fiction",
    chapters: [],
    sched: { intervalDays: 1, ease: 2.5, repetitions: 0, lapses: 0 },
    dueAt,
    lastReviewedAt: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };
}

const NOW = Date.parse("2026-12-30T12:00:00.000Z");

test("dueThreads keeps only stories whose review date has come, most overdue first", () => {
  const threads = [
    thread("future", "2027-01-10T00:00:00.000Z"),
    thread("recent", "2026-12-29T00:00:00.000Z"),
    thread("oldest", "2026-12-20T00:00:00.000Z"),
    thread("exactly-now", "2026-12-30T12:00:00.000Z"),
  ];
  assert.deepEqual(dueThreads(threads, NOW).map((t) => t.id), ["oldest", "recent", "exactly-now"]);
});

test("dueThreads is empty when nothing is due and does not mutate its input", () => {
  const threads = [thread("a", "2027-01-01T00:00:00.000Z"), thread("b", "2026-12-31T00:00:00.000Z")];
  const before = threads.map((t) => t.id).join(",");
  assert.deepEqual(dueThreads(threads, NOW), []);
  assert.equal(threads.map((t) => t.id).join(","), before);
});

test("parseThreadTab accepts the four tabs and falls back to the story", () => {
  assert.equal(parseThreadTab("recall"), "recall");
  assert.equal(parseThreadTab("crux"), "crux");
  assert.equal(parseThreadTab("dots"), "dots");
  assert.equal(parseThreadTab("story"), "story");
  assert.equal(parseThreadTab(undefined), "story");
  assert.equal(parseThreadTab("admin"), "story");
  assert.equal(parseThreadTab(""), "story");
});

test("parseThreadTab reads the first value when a parameter is repeated", () => {
  assert.equal(parseThreadTab(["recall", "crux"]), "recall");
  assert.equal(parseThreadTab([]), "story");
});
