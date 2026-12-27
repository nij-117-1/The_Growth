/**
 * Plain-Node checks for the Course Builder outline rules. Run from webui/:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/course-builder/lib/course-state.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  OUTLINE_MAX,
  addEntry,
  firstPendingIndex,
  getEntries,
  markRead,
  moveEntry,
  removeEntry,
  renameEntry,
  skipEntry,
  withEntries,
  type CourseEntry,
  type CourseState,
} from "./course-state";
import type { TutorialChapter } from "@/features/learning/explainer/types";

const chapter = { technical_explanation: "Body", key_terms: [], mental_model_analogy: "Like a map" } as unknown as TutorialChapter;

const pending = (title: string): CourseEntry => ({ title, status: "pending" });
const read = (title: string): CourseEntry => ({ title, status: "read", chapter });

function course(overrides: Partial<CourseState> = {}): CourseState {
  return {
    topic: "Git",
    expertise_level: "intermediate",
    explanation_style: "analogy",
    outline: [],
    chapters: [],
    prerequisites: [],
    next_request: "",
    ...overrides,
  } as CourseState;
}

test("happy path: first pending entry is the next chapter, and reading it locks it", () => {
  const entries = [read("Intro"), pending("Branches"), pending("Rebase")];
  assert.equal(firstPendingIndex(entries), 1);

  const after = markRead(entries, 1, chapter);
  assert.equal(after[1].status, "read");
  assert.equal(after[1].chapter, chapter);
  assert.equal(firstPendingIndex(after), 2);
});

test("happy path: a legacy course (outline + chapters only) loads with the first N entries read", () => {
  const legacy = course({ outline: ["A", "B", "C"], chapters: [chapter] });
  const entries = getEntries(legacy);
  assert.deepEqual(entries.map((entry) => entry.status), ["read", "pending", "pending"]);
});

test("happy path: withEntries keeps outline and chapters in step with entries", () => {
  const saved = withEntries(course(), [read("A"), pending("B")]);
  assert.deepEqual(saved.outline, ["A", "B"]);
  assert.equal(saved.chapters.length, 1);
});

test("happy path: skipped entries stay in the outline and can be read later", () => {
  const skipped = skipEntry([pending("A"), pending("B")], 0);
  assert.equal(skipped[0].status, "skipped");
  assert.equal(firstPendingIndex(skipped), 1);
  const later = markRead(skipped, 0, chapter);
  assert.equal(later[0].status, "read");
});

test("empty state: an empty outline has no next chapter", () => {
  assert.deepEqual(getEntries(course()), []);
  assert.equal(firstPendingIndex([]), -1);
});

test("empty input: a blank or over-long chapter title changes nothing", () => {
  const entries = [pending("A")];
  assert.equal(addEntry(entries, "   "), entries);
  assert.equal(addEntry(entries, "x".repeat(201)), entries);
  assert.equal(renameEntry(entries, 0, "  "), entries);
});

test("error path: read chapters are locked against rename, move and removal", () => {
  const entries = [read("A"), pending("B")];
  assert.equal(renameEntry(entries, 0, "Changed"), entries);
  assert.equal(removeEntry(entries, 0), entries);
  assert.equal(moveEntry(entries, 1, -1), entries, "nothing moves past a read chapter");
});

test("error path: a duplicate title and a full outline are refused", () => {
  const entries = [pending("Git basics")];
  assert.equal(addEntry(entries, "git BASICS"), entries);
  const full = Array.from({ length: OUTLINE_MAX }, (_, i) => pending(`T${i}`));
  assert.equal(addEntry(full, "One more"), full);
});

test("error path: the outline keeps at least one entry", () => {
  const entries = [pending("Only")];
  assert.equal(removeEntry(entries, 0), entries);
});
