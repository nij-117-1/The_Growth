/**
 * Tests for turning model output and stored data into typed values. Bad fields fall back, broken items are dropped.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONFIDENCE_DEFAULTS } from "../options";
import type { ConfidenceFormValues } from "../types";
import {
  toConfidenceForm,
  toConfidenceLog,
  toConfidenceSet,
  toConfidenceTask,
  toConfidenceTaskResult,
} from "./normalise";
import { INSTRUCTIONS_MAX, SITUATION_MAX } from "./validate";

const DEFAULTS: ConfidenceFormValues = { ...CONFIDENCE_DEFAULTS };

test("toConfidenceTask keeps good fields and drops blank steps", () => {
  const task = toConfidenceTask({
    title: "Say thanks",
    why: "Gratitude is easy to start.",
    steps: ["Pick a person", "", "Say it once", 7],
    successSign: "You said it.",
    extra: "ignored",
  });
  assert.deepEqual(task, {
    title: "Say thanks",
    why: "Gratitude is easy to start.",
    steps: ["Pick a person", "Say it once", "7"],
    successSign: "You said it.",
  });
});

test("toConfidenceTask gives empty values for non-object input", () => {
  for (const raw of [null, undefined, "task", 3, ["title"]]) {
    assert.deepEqual(toConfidenceTask(raw), { title: "", why: "", steps: [], successSign: "" });
  }
});

test("toConfidenceTaskResult drops tasks with no title and keeps the coach note", () => {
  const result = toConfidenceTaskResult({
    tasks: [{ title: "Ask for a link" }, { why: "no title here" }, null, { title: "" }],
    coachNote: "Go gently.",
  });
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0].title, "Ask for a link");
  assert.equal(result.coachNote, "Go gently.");
});

test("toConfidenceTaskResult gives an empty result when tasks is not a list", () => {
  for (const raw of [{ tasks: "none" }, { tasks: { 0: { title: "x" } } }, null, "text"]) {
    assert.deepEqual(toConfidenceTaskResult(raw), { tasks: [], coachNote: "" });
  }
});

test("toConfidenceForm keeps valid values and uses defaults for bad ones", () => {
  assert.deepEqual(toConfidenceForm({ focus: "  ask  ", situation: "Lunch", comfort: "high", instructions: "" }, DEFAULTS), {
    focus: "ask",
    situation: "Lunch",
    comfort: "high",
    instructions: "",
  });
  assert.deepEqual(toConfidenceForm({ focus: "", comfort: "extreme", situation: 5 }, DEFAULTS), DEFAULTS);
  assert.deepEqual(toConfidenceForm(null, DEFAULTS), DEFAULTS);
});

test("toConfidenceForm cuts situation and instructions to their limits", () => {
  const form = toConfidenceForm(
    { situation: "s".repeat(SITUATION_MAX + 50), instructions: "i".repeat(INSTRUCTIONS_MAX + 50) },
    DEFAULTS,
  );
  assert.equal(form.situation.length, SITUATION_MAX);
  assert.equal(form.instructions.length, INSTRUCTIONS_MAX);
});

test("toConfidenceSet drops an item without an id", () => {
  assert.equal(toConfidenceSet({ form: {}, result: {} }, DEFAULTS), null);
  assert.equal(toConfidenceSet({ id: "" }, DEFAULTS), null);
  assert.equal(toConfidenceSet("set", DEFAULTS), null);
});

test("toConfidenceSet fills in missing times from each other", () => {
  const set = toConfidenceSet({ id: "s1", updatedAt: "2026-03-02T09:00:00.000Z" }, DEFAULTS);
  assert.ok(set);
  assert.equal(set.createdAt, "2026-03-02T09:00:00.000Z");
  assert.equal(set.updatedAt, "2026-03-02T09:00:00.000Z");
  assert.deepEqual(set.form, DEFAULTS);
  assert.deepEqual(set.result, { tasks: [], coachNote: "" });
});

test("toConfidenceSet ignores a bad timestamp and uses the stored one that is valid", () => {
  const set = toConfidenceSet(
    { id: "s2", createdAt: "not a date", updatedAt: "2026-03-04T08:00:00.000Z" },
    DEFAULTS,
  );
  assert.ok(set);
  assert.equal(set.createdAt, "2026-03-04T08:00:00.000Z");
});

test("toConfidenceLog returns an empty log for broken input", () => {
  for (const raw of [null, undefined, "log", []]) {
    assert.deepEqual(toConfidenceLog(raw), { entries: [], active: null });
  }
});

test("toConfidenceLog drops entries with a bad rating, focus or time", () => {
  const good = {
    id: "e1",
    title: "Ask a question",
    focus: "ask",
    before: 2,
    after: 4,
    reflection: "Fine",
    completedAt: "2026-03-01T10:00:00.000Z",
  };
  const log = toConfidenceLog({
    entries: [
      good,
      { ...good, id: "e2", before: 0 },
      { ...good, id: "e3", after: 6 },
      { ...good, id: "e4", focus: "" },
      { ...good, id: "e5", completedAt: "soon" },
      { ...good, id: "" },
      "entry",
    ],
  });
  assert.deepEqual(log.entries.map((item) => item.id), ["e1"]);
});

test("toConfidenceLog keeps an active round and clears a planned day that is not a real date", () => {
  const task = { title: "Speak once", why: "", steps: [], successSign: "" };
  const log = toConfidenceLog({
    active: {
      task,
      focus: "speak-up",
      before: 3,
      plannedFor: "2026-02-31",
      startedAt: "2026-03-02T09:00:00.000Z",
      doneAt: null,
      after: 9,
      reflection: "r".repeat(600),
    },
  });
  assert.ok(log.active);
  assert.equal(log.active.before, 3);
  assert.equal(log.active.after, null);
  assert.equal(log.active.plannedFor, null);
  assert.equal(log.active.reflection.length, 500);
});

test("toConfidenceLog drops an active round with no task title or no start time", () => {
  assert.equal(toConfidenceLog({ active: { task: { why: "x" }, focus: "ask", startedAt: "2026-03-02T09:00:00.000Z" } }).active, null);
  assert.equal(
    toConfidenceLog({ active: { task: { title: "T" }, focus: "ask", startedAt: "" } }).active,
    null,
  );
});
