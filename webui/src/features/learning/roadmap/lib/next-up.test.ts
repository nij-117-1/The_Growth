// Tests for nextOpenNode and pickNextUp: the next open point with its main point and milestone, and the one next step across roadmaps.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Roadmap, RoadmapMainPoint, RoadmapSubtopic } from "../types";
import { nextOpenNode, pickNextUp } from "./progress";

const sub = (id: string, done: boolean, subtopics: RoadmapSubtopic[] = []): RoadmapSubtopic => ({
  id,
  title: `Title ${id}`,
  done,
  subtopics,
});

const main = (id: string, done: boolean, subtopics: RoadmapSubtopic[] = [], milestone?: string): RoadmapMainPoint => ({
  id,
  title: `Main ${id}`,
  done,
  subtopics,
  ...(milestone === undefined ? {} : { milestone }),
});

const roadmap = (id: string, updatedAt: string, main_topics: RoadmapMainPoint[]): Roadmap =>
  ({ id, updatedAt, main_topics, subject: `Subject ${id}` }) as unknown as Roadmap;

test("nextOpenNode returns a main point that is itself open, with no parent and its milestone", () => {
  const next = nextOpenNode(roadmap("r", "2026-01-01", [main("a", true), main("b", false, [], "Run three interviews")]));
  assert.deepEqual(next, { path: ["b"], title: "Main b", mainTitle: null, milestone: "Run three interviews" });
});

test("nextOpenNode returns a subpoint with its main point title and the main point milestone", () => {
  const next = nextOpenNode(
    roadmap("r", "2026-01-01", [main("a", true, [sub("a1", true), sub("a2", false)], "  Test with five people  ")]),
  );
  assert.deepEqual(next, {
    path: ["a", "a2"],
    title: "Title a2",
    mainTitle: "Main a",
    milestone: "Test with five people",
  });
});

test("nextOpenNode walks down a branch whose main point is done but has an open subpoint", () => {
  const next = nextOpenNode(roadmap("r", "2026-01-01", [main("a", true, [sub("a1", true, [sub("a1x", false)])])]));
  assert.deepEqual(next?.path, ["a", "a1", "a1x"]);
  assert.equal(next?.mainTitle, "Main a");
});

test("nextOpenNode treats a blank milestone as none and returns null when all points are done", () => {
  const open = nextOpenNode(roadmap("r", "2026-01-01", [main("a", false, [], "   ")]));
  assert.equal(open?.milestone, null);
  assert.equal(nextOpenNode(roadmap("r", "2026-01-01", [main("a", true, [sub("a1", true)])])), null);
  assert.equal(nextOpenNode(roadmap("r", "2026-01-01", [])), null);
});

test("pickNextUp chooses the most recently updated roadmap that still has an open point", () => {
  const older = roadmap("old", "2026-01-01T00:00:00.000Z", [main("a", false)]);
  const newestDone = roadmap("done", "2026-03-01T00:00:00.000Z", [main("a", true)]);
  const newer = roadmap("new", "2026-02-01T00:00:00.000Z", [main("b", false)]);
  const picked = pickNextUp([older, newestDone, newer]);
  assert.equal(picked?.roadmap.id, "new");
  assert.equal(picked?.next.title, "Main b");
});

test("pickNextUp returns null when no roadmap has anything left", () => {
  assert.equal(pickNextUp([]), null);
  assert.equal(pickNextUp([roadmap("r", "2026-01-01", [main("a", true)])]), null);
});
