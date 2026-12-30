// Checks the My Projects summary counts and the "pick up next" choice.
import test from "node:test";
import assert from "node:assert/strict";
import { nextUpProject, projectProgress } from "./progress";

test("projectProgress: counts each status and rounds the done share", () => {
  const result = projectProgress([
    { status: "done" },
    { status: "in_progress" },
    { status: "not_started" },
  ]);
  assert.deepEqual(result, { total: 3, done: 1, inProgress: 1, notStarted: 1, percent: 33 });
});

test("projectProgress: an empty list is all zeros", () => {
  assert.deepEqual(projectProgress([]), { total: 0, done: 0, inProgress: 0, notStarted: 0, percent: 0 });
});

test("nextUpProject: prefers the newest in-progress project", () => {
  const picked = nextUpProject([
    { id: "a", status: "not_started", createdAt: "2026-01-05" },
    { id: "b", status: "in_progress", createdAt: "2026-01-01" },
    { id: "c", status: "in_progress", createdAt: "2026-01-03" },
  ]);
  assert.equal(picked?.id, "c");
});

test("nextUpProject: falls back to the newest not-started project", () => {
  const picked = nextUpProject([
    { id: "a", status: "done", createdAt: "2026-01-09" },
    { id: "b", status: "not_started", createdAt: "2026-01-02" },
    { id: "c", status: "not_started", createdAt: "2026-01-04" },
  ]);
  assert.equal(picked?.id, "c");
});

test("nextUpProject: null when everything is done or the list is empty", () => {
  assert.equal(nextUpProject([{ id: "a", status: "done", createdAt: "2026-01-01" }]), null);
  assert.equal(nextUpProject([]), null);
});
