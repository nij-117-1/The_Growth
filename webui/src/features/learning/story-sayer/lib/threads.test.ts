/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/story-sayer/lib/threads.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { StoryThread } from "../types";
import { applyThreadChange, visibleThreads } from "./threads";

const PY = "subject-python";
const GO = "subject-go";
const pythonScope: MasterSubjectScope = { activeId: PY, legacyId: PY };

function thread(id: string, masterSubjectId: string, updatedAt: string, title = id): StoryThread {
  return {
    id,
    masterSubjectId,
    title,
    style: "Adventure quest",
    chapters: [],
    sched: { intervalDays: 1, ease: 2.5, repetitions: 0, lapses: 0 },
    dueAt: "2026-12-28T00:00:00.000Z",
    lastReviewedAt: null,
    createdAt: updatedAt,
    updatedAt,
  };
}

const older = thread("older", PY, "2026-12-01T00:00:00.000Z");
const newer = thread("newer", PY, "2026-12-20T00:00:00.000Z");
const goStory = thread("go-story", GO, "2026-12-25T00:00:00.000Z");
const legacy = thread("legacy", "", "2026-12-10T00:00:00.000Z");
const all = [older, goStory, newer, legacy];

test("happy path: the active skill's stories, newest first", () => {
  assert.deepEqual(visibleThreads(all, pythonScope).map((t) => t.id), ["newer", "legacy", "older"]);
});

test("skill rule: a story under another skill does not show, and cannot be changed", () => {
  assert.ok(!visibleThreads(all, pythonScope).some((t) => t.id === "go-story"));
  assert.deepEqual(visibleThreads(all, { activeId: GO, legacyId: PY }).map((t) => t.id), ["go-story"]);
  assert.throws(() => applyThreadChange(all, "go-story", pythonScope, () => null), /no longer exists/);
});

test("untagged (legacy) stories belong to the oldest subject", () => {
  assert.ok(visibleThreads(all, { activeId: PY, legacyId: PY }).some((t) => t.id === "legacy"));
  assert.ok(!visibleThreads(all, { activeId: GO, legacyId: PY }).some((t) => t.id === "legacy"));
});

test("empty state: no stories, or no active subject, gives an empty list", () => {
  assert.deepEqual(visibleThreads([], pythonScope), []);
  assert.deepEqual(visibleThreads(all, { activeId: null, legacyId: PY }), []);
});

test("happy path: a change returns the saved story and keeps the others", () => {
  const { threads, saved } = applyThreadChange(all, "newer", pythonScope, (t) => ({ ...t, title: "Renamed" }));
  assert.equal(saved?.title, "Renamed");
  assert.equal(threads.length, all.length);
  assert.equal(threads.find((t) => t.id === "older"), older);
});

test("delete: returning null removes the story and returns no saved value", () => {
  const { threads, saved } = applyThreadChange(all, "older", pythonScope, () => null);
  assert.equal(saved, null);
  assert.ok(!threads.some((t) => t.id === "older"));
  assert.equal(threads.length, all.length - 1);
});

test("error path: an unknown id throws and nothing is written", () => {
  assert.throws(() => applyThreadChange(all, "missing", pythonScope, (t) => t), /no longer exists/);
});
