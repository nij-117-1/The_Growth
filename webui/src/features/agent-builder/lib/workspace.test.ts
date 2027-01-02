import assert from "node:assert/strict";
import { test } from "node:test";
import type { UIMessage } from "ai";
import { canvasChange, itemName, mergeAnswers, quizKey, readItems, validAnswer, withAnswer } from "./workspace";

const part = (name: string, input: unknown, output: unknown = {}) => ({ type: `tool-${name}`, toolCallId: `call-${name}`, state: "output-available", input, output }) as unknown as UIMessage["parts"][number];
const steps = part("show_steps", { title: "Plan", steps: [{ title: "Read" }] });
const diagram = part("show_diagram", { title: "Flow", code: "flowchart TD\nA-->B" });

test("cards and diagrams are listed in the order they were made", () => {
  const items = readItems([{ id: "m", role: "assistant", parts: [steps, { type: "text", text: "hi" }, diagram] }]);
  assert.deepEqual(items.map((item) => itemName(item)), [{ label: "Steps", title: "Plan" }, { label: "Diagram", title: "Flow" }]);
});

test("only a successful canvas change counts", () => {
  assert.deepEqual(canvasChange(part("canvas_write", { content: "# Notes\ntext" }, { version: 1 })), { title: "Notes" });
  assert.deepEqual(canvasChange(part("canvas_edit", { edits: [] }, { version: 2 })), { title: "Updated" });
  assert.equal(canvasChange(part("canvas_write", { content: "x" }, { error: "conflict" })), null);
  assert.equal(canvasChange(part("canvas_read", {}, { version: 1 })), null);
});

test("a quiz answer is kept once, under a key that follows the questions", () => {
  const key = quizKey("call_0", [{ question: "A?" }]);
  assert.notEqual(key, quizKey("call_0", [{ question: "B?" }]));
  assert.ok(validAnswer(key, 0, 1));
  assert.ok(!validAnswer(key, 8, 1) && !validAnswer(key, 0, -1) && !validAnswer("__proto__ x", 0, 1));
  const first = withAnswer({}, key, 0, 1);
  assert.deepEqual(withAnswer(first, key, 0, 2)[key], { 0: 1 });
  assert.deepEqual(mergeAnswers(first, { [key]: { 1: 3 } })[key], { 0: 1, 1: 3 });
});
