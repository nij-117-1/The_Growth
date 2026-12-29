/**
 * Tests for turning raw model output into the typed task batch. The model's JSON is not trusted, so
 * wrongly typed or empty entries must be dropped rather than crash the screen. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/learning/learning-tasks/lib/normalize.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeGuideTasks } from "./normalize";

test("normalizeGuideTasks keeps a well-formed batch and its mentor feedback", () => {
  const result = normalizeGuideTasks({
    mentorFeedback: "  Steady progress.  ",
    taskList: [
      {
        title: "Build a CRUD API",
        description: "Done when: returns 201.",
        difficulty: "Easy",
        learningOutcomes: ["routing", "validation"],
        estimatedHours: 3,
      },
    ],
  });
  assert.equal(result.mentorFeedback, "Steady progress.");
  assert.deepEqual(result.tasks, [
    {
      title: "Build a CRUD API",
      description: "Done when: returns 201.",
      difficulty: "Easy",
      learningOutcomes: ["routing", "validation"],
      estimatedHours: 3,
    },
  ]);
});

test("normalizeGuideTasks returns an empty batch when the model sends no list (empty state)", () => {
  assert.deepEqual(normalizeGuideTasks({}), { mentorFeedback: "", tasks: [] });
  assert.deepEqual(normalizeGuideTasks({ mentorFeedback: "Hi", taskList: "not a list" }), { mentorFeedback: "Hi", tasks: [] });
});

test("normalizeGuideTasks drops items that are not records or have neither a title nor a description", () => {
  const result = normalizeGuideTasks({
    taskList: [null, "text", 42, ["nested"], { title: "   ", description: "" }, { title: "Keep" }],
  });
  assert.deepEqual(result.tasks.map((item) => item.title), ["Keep"]);
});

test("normalizeGuideTasks keeps a task that has only a description", () => {
  const result = normalizeGuideTasks({ taskList: [{ description: "Write a parser" }] });
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0].title, "");
  assert.equal(result.tasks[0].description, "Write a parser");
});

test("normalizeGuideTasks reads learningOutcomes from a list or a newline-separated string", () => {
  const fromList = normalizeGuideTasks({ taskList: [{ title: "A", learningOutcomes: [" one ", "", "two"] }] });
  const fromText = normalizeGuideTasks({ taskList: [{ title: "A", learningOutcomes: " one \n\n two " }] });
  assert.deepEqual(fromList.tasks[0].learningOutcomes, ["one", "two"]);
  assert.deepEqual(fromText.tasks[0].learningOutcomes, ["one", "two"]);
});

test("normalizeGuideTasks turns a numeric string into hours and a bad value into null", () => {
  const result = normalizeGuideTasks({
    taskList: [
      { title: "A", estimatedHours: "2.6" },
      { title: "B", estimatedHours: "soon" },
      { title: "C", estimatedHours: Number.NaN },
    ],
  });
  assert.deepEqual(result.tasks.map((item) => item.estimatedHours), [3, null, null]);
});
