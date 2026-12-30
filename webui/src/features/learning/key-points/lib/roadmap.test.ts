import { test } from "node:test";
import assert from "node:assert/strict";
import { isRoadmapState, roadmapProgress, roadmapToMarkdown, splitByUnderstood } from "./roadmap";
import type { KeyPointsState } from "../types";

const saved: KeyPointsState = {
  topic: "UI vs UX differences",
  expertise_level: "beginner",
  explanation_style: "plain",
  summary: "UI is what you see. UX is how it feels to use.",
  knowledge_roadmap: [
    { concept: "UI", main_point: "The look of the screen.", detail: null },
    {
      concept: "UX",
      main_point: "The feel of using it.",
      detail: { detailed_explanation: "UX covers the whole journey.", practical_example: "A slow checkout." },
      understood: true,
    },
  ],
} as unknown as KeyPointsState;

test("happy path: a current saved roadmap is accepted", () => {
  assert.equal(isRoadmapState(saved), true);
});

test("saved shape: an old one-shot draft is rejected, so it is ignored", () => {
  assert.equal(isRoadmapState({ topic: "x", points: ["a"] }), false);
  assert.equal(isRoadmapState({ topic: "x", knowledge_roadmap: [{ concept: "UI" }] }), false);
});

test("saved shape: a roadmap with a missing or non-text point is rejected", () => {
  assert.equal(isRoadmapState({ topic: "x", knowledge_roadmap: [null] }), false);
  assert.equal(isRoadmapState({ topic: "x", knowledge_roadmap: [{ concept: "UI", main_point: 3 }] }), false);
});

test("empty state: nothing saved gives no roadmap", () => {
  assert.equal(isRoadmapState(null), false);
  assert.equal(isRoadmapState(undefined), false);
  assert.equal(isRoadmapState("text"), false);
});

test("copy text: points are numbered and opened details are included", () => {
  const text = roadmapToMarkdown(saved);
  assert.match(text, /^## Summary\n\nUI is what you see/);
  assert.match(text, /### 1\. UI\n\nThe look of the screen\./);
  assert.match(text, /\*\*Practical example:\*\* A slow checkout\./);
});

test("copy text: a point with no opened detail has no practical example line", () => {
  const text = roadmapToMarkdown(saved);
  const firstPoint = text.slice(text.indexOf("### 1."), text.indexOf("### 2."));
  assert.doesNotMatch(firstPoint, /Practical example/);
});

test("progress: counts ticks and points at the first one not yet understood", () => {
  const points = [{ understood: true }, {}, { understood: false }, { understood: true }];
  assert.deepEqual(roadmapProgress(points), { understood: 2, total: 4, nextIndex: 1 });
});

test("progress: when every point is ticked there is no next point", () => {
  assert.deepEqual(roadmapProgress([{ understood: true }, { understood: true }]), { understood: 2, total: 2, nextIndex: null });
});

test("progress: an empty map has nothing to do", () => {
  assert.deepEqual(roadmapProgress([]), { understood: 0, total: 0, nextIndex: null });
});

test("split: still-to-learn and ticked indexes keep roadmap order and original numbers", () => {
  const points = [{ understood: true }, {}, { understood: true }, {}];
  assert.deepEqual(splitByUnderstood(points), { open: [1, 3], done: [0, 2] });
});
