// Tests for progress.ts beyond the basics: the reading-order path to the next open point, and rounding.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Roadmap, RoadmapSubtopic } from "../types";
import { computeProgress, nextOpenPath, nextOpenTitle } from "./progress";

const point = (id: string, done: boolean, subtopics: RoadmapSubtopic[] = []): RoadmapSubtopic => ({
  id,
  title: `Title ${id}`,
  done,
  subtopics,
});
const roadmapWith = (main_topics: RoadmapSubtopic[]): Roadmap => ({ main_topics }) as unknown as Roadmap;

test("nextOpenPath returns the ids from the main point down to the first open point", () => {
  const roadmap = roadmapWith([
    point("a", true, [point("a1", true, [point("a1x", false)]), point("a2", false)]),
    point("b", false),
  ]);
  assert.deepEqual(nextOpenPath(roadmap), ["a", "a1", "a1x"]);
});

test("nextOpenPath returns a top-level path when the main point itself is open", () => {
  assert.deepEqual(nextOpenPath(roadmapWith([point("a", false, [point("a1", true)])])), ["a"]);
});

test("nextOpenPath returns null when everything is done or the roadmap is empty", () => {
  assert.equal(nextOpenPath(roadmapWith([point("a", true, [point("a1", true)])])), null);
  assert.equal(nextOpenPath(roadmapWith([])), null);
});

test("nextOpenPath and nextOpenTitle agree on which point is next", () => {
  const roadmap = roadmapWith([point("a", true, [point("a1", false)]), point("b", false)]);
  const path = nextOpenPath(roadmap);
  assert.ok(path);
  assert.equal(path[path.length - 1], "a1");
  assert.equal(nextOpenTitle(roadmap), "Title a1");
});

const percentCases: Array<[string, Roadmap, { done: number; total: number; percent: number }]> = [
  ["nothing done", roadmapWith([point("a", false), point("b", false), point("c", false)]), { done: 0, total: 3, percent: 0 }],
  ["one of three rounds down", roadmapWith([point("a", true), point("b", false), point("c", false)]), { done: 1, total: 3, percent: 33 }],
  ["two of three rounds up", roadmapWith([point("a", true), point("b", true), point("c", false)]), { done: 2, total: 3, percent: 67 }],
  ["everything done", roadmapWith([point("a", true, [point("a1", true)])]), { done: 2, total: 2, percent: 100 }],
  ["half of a deep tree", roadmapWith([point("a", true, [point("a1", false, [point("a1x", true)])])]), { done: 2, total: 3, percent: 67 }],
];

test("computeProgress gives the right counts and rounded percent in each case", () => {
  for (const [label, roadmap, expected] of percentCases) {
    assert.deepEqual(computeProgress(roadmap), expected, label);
  }
});
