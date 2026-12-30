import test from "node:test";
import assert from "node:assert/strict";
import type { CareerPath } from "../../types";
import type { Grant } from "../types";
import { coachProgress } from "./progress";

const NOW = "2026-12-30T12:00:00.000Z";
const DAY = 24 * 3_600_000;
const ago = (days: number) => new Date(Date.parse(NOW) - days * DAY).toISOString();

const path: CareerPath = {
  id: "p1",
  goal: "Run 5 km",
  field: "Running",
  pack: "sport",
  country: "",
  hoursPerWeek: 3,
  stages: [
    {
      id: "s1",
      title: "Base",
      summary: "",
      checkpoints: [
        { id: "c1", text: "Run 1 km", done: true },
        { id: "c2", text: "Run 3 km", done: false },
      ],
    },
    { id: "s2", title: "Build", summary: "", checkpoints: [{ id: "c3", text: "Run 5 km", done: false }] },
  ],
  stageId: "s1",
  aiDrafted: false,
  sources: [],
  createdAt: "x",
  updatedAt: "x",
};

function grant(over: Partial<Grant> = {}): Grant {
  return {
    id: "g1",
    coach: "coach",
    pathId: "p1",
    status: "active",
    shareScores: false,
    createdAt: ago(30),
    comments: [],
    commentTimes: [],
    confirmed: [],
    ...over,
  };
}

test("counts every checkpoint on the path, even with none confirmed", () => {
  const progress = coachProgress(grant(), path, NOW);
  assert.equal(progress.total, 3);
  assert.equal(progress.confirmed, 0);
  assert.equal(progress.lastComment, null);
});

test("counts only confirmations whose wording still matches the checkpoint", () => {
  const stored = grant({
    confirmed: [
      { checkpointId: "c1", text: "Run 1 km", at: ago(2) },
      { checkpointId: "c2", text: "Old wording", at: ago(2) },
    ],
  });
  assert.equal(coachProgress(stored, path, NOW).confirmed, 1);
});

test("counts comments from the last seven days and finds the newest", () => {
  const stored = grant({
    comments: [
      { id: "a", text: "old", at: ago(10) },
      { id: "b", text: "recent", at: ago(3) },
      { id: "c", text: "newest", at: ago(1) },
    ],
  });
  const progress = coachProgress(stored, path, NOW);
  assert.equal(progress.newComments, 2);
  assert.equal(progress.lastComment, ago(1));
});

test("a missing path gives zero checkpoints instead of failing", () => {
  const progress = coachProgress(grant({ confirmed: [{ checkpointId: "c1", text: "Run 1 km", at: ago(1) }] }), undefined, NOW);
  assert.deepEqual(progress, { total: 0, confirmed: 0, newComments: 0, lastComment: null });
});

test("ignores comment times that do not parse", () => {
  const stored = grant({ comments: [{ id: "x", text: "bad time", at: "not a date" }] });
  const progress = coachProgress(stored, path, NOW);
  assert.equal(progress.newComments, 0);
  assert.equal(progress.lastComment, null);
});
