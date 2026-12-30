import { test } from "node:test";
import assert from "node:assert/strict";
import { focusForTask, isUnchangedSince, progressSummary } from "./progress";
import type { Attempt } from "../types";

const base = { exerciseId: "create-challenge", app: "create" as const, field: "", id: "", response: "my text", updatedAt: "" };
const make = (over: Partial<Attempt>): Attempt => ({ ...base, id: "x", prompt: "Task A", feedback: null, createdAt: "2026-01-01T00:00:00.000Z", ...over });
const feedback = (nextStep: string) => ({ strength: "s", improve: "i", nextStep, example: "" });

test("focusForTask returns the newest next step for the same task", () => {
  const list = [
    make({ id: "old", createdAt: "2026-01-01T00:00:00.000Z", feedback: feedback("Old step") }),
    make({ id: "new", createdAt: "2026-02-01T00:00:00.000Z", feedback: feedback("New step") }),
  ];
  assert.deepEqual(focusForTask(list, "Task A"), { text: "New step", savedAt: "2026-02-01T00:00:00.000Z" });
});

test("focusForTask ignores feedback given on a different task", () => {
  const list = [make({ prompt: "Task B", feedback: feedback("Only for B") })];
  assert.equal(focusForTask(list, "Task A"), null);
});

test("focusForTask skips blank next steps and attempts with no feedback", () => {
  const list = [
    make({ id: "blank", createdAt: "2026-03-01T00:00:00.000Z", feedback: feedback("   ") }),
    make({ id: "none", createdAt: "2026-02-01T00:00:00.000Z", feedback: null }),
    make({ id: "good", createdAt: "2026-01-01T00:00:00.000Z", feedback: feedback("Keep it short") }),
  ];
  assert.equal(focusForTask(list, "Task A")?.text, "Keep it short");
});

test("focusForTask matches the task ignoring surrounding spaces", () => {
  const list = [make({ prompt: "  Task A  ", feedback: feedback("Trim me") })];
  assert.equal(focusForTask(list, "Task A")?.text, "Trim me");
});

test("progressSummary counts saved attempts and those with feedback", () => {
  const list = [make({ feedback: feedback("x") }), make({ id: "y" }), make({ id: "z", feedback: feedback("y") })];
  assert.deepEqual(progressSummary(list), { saved: 3, withFeedback: 2 });
  assert.deepEqual(progressSummary([]), { saved: 0, withFeedback: 0 });
});

test("isUnchangedSince is true only when the typed text matches the saved text", () => {
  const saved = make({ response: "a six word story" });
  assert.equal(isUnchangedSince(saved, "  a six word story  "), true);
  assert.equal(isUnchangedSince(saved, "a six word story, edited"), false);
  assert.equal(isUnchangedSince(saved, ""), false);
});

test("isUnchangedSince treats an empty box as saved for a photo-only attempt", () => {
  assert.equal(isUnchangedSince(make({ response: "(photo)" }), ""), true);
  assert.equal(isUnchangedSince(make({ response: "(photo)" }), "now some text"), false);
});
