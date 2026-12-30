/**
 * Tests for choosing the next task on the home page.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ConfidenceEntry, ConfidenceSet, ConfidenceTask } from "../types";
import { nextStep } from "./next-step";

function task(title: string): ConfidenceTask {
  return { title, why: "", steps: [], successSign: "" };
}

function set(id: string, focus: string, updatedAt: string, titles: string[]): ConfidenceSet {
  return {
    id,
    form: { focus, situation: "", comfort: "low", instructions: "" },
    result: { tasks: titles.map(task), coachNote: "" },
    createdAt: updatedAt,
    updatedAt,
  };
}

function entry(id: string, focus: string, title: string): ConfidenceEntry {
  return { id, title, focus, before: 2, after: 3, reflection: "", completedAt: "2026-12-01T10:00:00.000Z" };
}

test("no sets means no next step", () => {
  assert.equal(nextStep([], []), null);
});

test("the first task of the newest set is the next step", () => {
  const older = set("a", "speak-up", "2026-12-01T00:00:00.000Z", ["Old one"]);
  const newer = set("b", "ask", "2026-12-20T00:00:00.000Z", ["Ask for a hand", "Second"]);
  const result = nextStep([older, newer], []);
  assert.equal(result?.set.id, "b");
  assert.equal(result?.task.title, "Ask for a hand");
});

test("a finished task in the same area is skipped", () => {
  const s = set("a", "speak-up", "2026-12-01T00:00:00.000Z", ["First", "Second"]);
  const result = nextStep([s], [entry("e1", "speak-up", "First")]);
  assert.equal(result?.task.title, "Second");
});

test("the same title finished in another area does not count", () => {
  const s = set("a", "speak-up", "2026-12-01T00:00:00.000Z", ["First"]);
  const result = nextStep([s], [entry("e1", "ask", "First")]);
  assert.equal(result?.task.title, "First");
});

test("when the newest set is finished, the next set with open tasks is used", () => {
  const older = set("a", "speak-up", "2026-12-01T00:00:00.000Z", ["Open task"]);
  const newer = set("b", "ask", "2026-12-20T00:00:00.000Z", ["Done task"]);
  const result = nextStep([older, newer], [entry("e1", "ask", "Done task")]);
  assert.equal(result?.set.id, "a");
  assert.equal(result?.task.title, "Open task");
});

test("when every task is finished there is no next step", () => {
  const s = set("a", "speak-up", "2026-12-01T00:00:00.000Z", ["One", "Two"]);
  const result = nextStep([s], [entry("e1", "speak-up", "One"), entry("e2", "speak-up", " Two ")]);
  assert.equal(result, null);
});

test("sets are not reordered in place", () => {
  const older = set("a", "speak-up", "2026-12-01T00:00:00.000Z", ["X"]);
  const newer = set("b", "ask", "2026-12-20T00:00:00.000Z", ["Y"]);
  const sets = [older, newer];
  nextStep(sets, []);
  assert.deepEqual(sets.map((item) => item.id), ["a", "b"]);
});
