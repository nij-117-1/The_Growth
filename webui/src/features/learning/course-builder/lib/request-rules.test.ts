// src/features/learning/course-builder/lib/request-rules.test.ts
/**
 * Checks the input rules the Course Builder server actions enforce (the shared explainer
 * schemas they parse with). Run from webui/:
 *   node /tmp/opencode/run-test.cjs src/features/learning/course-builder/lib/request-rules.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { TutorialChapterRequestSchema, TutorialRequestSchema } from "@/features/learning/explainer/types";

const validChapter = {
  topic: "Git",
  expertise_level: "beginner",
  explanation_style: "practical",
  outline: ["Basics", "Branches", "Rebase"],
  chapter_index: 1,
  learner_request: "Show a diagram",
};

test("happy path: a valid chapter request parses and keeps its fields", () => {
  const parsed = TutorialChapterRequestSchema.parse(validChapter);
  assert.equal(parsed.chapter_index, 1);
  assert.equal(parsed.learner_request, "Show a diagram");
});

test("empty state: a missing learner request defaults to an empty string", () => {
  const { learner_request: _omit, ...withoutRequest } = validChapter;
  assert.equal(TutorialChapterRequestSchema.parse(withoutRequest).learner_request, "");
});

test("happy path: the topic and the learner request are trimmed", () => {
  const parsed = TutorialChapterRequestSchema.parse({ ...validChapter, topic: "  Git  ", learner_request: "  hi  " });
  assert.equal(parsed.topic, "Git");
  assert.equal(parsed.learner_request, "hi");
});

test("boundary: chapter_index must point inside the outline", () => {
  const cases: Array<[number, boolean]> = [
    [0, true],
    [2, true],
    [3, false],
    [-1, false],
    [1.5, false],
  ];
  for (const [index, ok] of cases) {
    const result = TutorialChapterRequestSchema.safeParse({ ...validChapter, chapter_index: index });
    assert.equal(result.success, ok, `chapter_index ${index}`);
  }
});

test("boundary: the outline holds 1 to 12 titles", () => {
  const title = (i: number) => `T${i}`;
  const twelve = Array.from({ length: 12 }, (_, i) => title(i));
  assert.equal(TutorialChapterRequestSchema.safeParse({ ...validChapter, outline: twelve, chapter_index: 0 }).success, true);
  assert.equal(
    TutorialChapterRequestSchema.safeParse({ ...validChapter, outline: [...twelve, "T12"], chapter_index: 0 }).success,
    false,
  );
  assert.equal(TutorialChapterRequestSchema.safeParse({ ...validChapter, outline: [], chapter_index: 0 }).success, false);
});

test("error path: blank outline titles, over-long requests and an unknown chapter are refused", () => {
  const cases: Array<[string, object]> = [
    ["blank outline title", { outline: ["Basics", "   "] }],
    ["learner request over 1000 characters", { learner_request: "x".repeat(1001) }],
    ["chapter index past the outline", { chapter_index: 9 }],
  ];
  for (const [label, override] of cases) {
    assert.equal(TutorialChapterRequestSchema.safeParse({ ...validChapter, ...override }).success, false, label);
  }
});

test("boundary: a learner request of exactly 1000 characters is accepted", () => {
  const result = TutorialChapterRequestSchema.safeParse({ ...validChapter, learner_request: "x".repeat(1000) });
  assert.equal(result.success, true);
});

test("error path: the plan request needs a topic, and the topic is capped at 200 characters", () => {
  const base = { expertise_level: "beginner", explanation_style: "practical" };
  assert.equal(TutorialRequestSchema.safeParse({ ...base, topic: "   " }).success, false, "blank topic");
  assert.equal(TutorialRequestSchema.safeParse({ ...base, topic: "t".repeat(201) }).success, false, "topic over 200");
  assert.equal(TutorialRequestSchema.safeParse({ ...base, topic: "t".repeat(200) }).success, true, "topic at 200");
});
