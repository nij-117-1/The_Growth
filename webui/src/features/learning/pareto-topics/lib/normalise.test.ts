// src/features/learning/pareto-topics/lib/normalise.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { PARETO_DEFAULTS } from "../options";
import { mergeKept } from "./kept";
import { toParetoList, toParetoResult, toParetoTopic } from "./normalise";

const FIXED = "2026-02-01T10:00:00.000Z";

test("empty state: a model reply with no fields gives no topics, no skips and a blank note", () => {
  assert.deepEqual(toParetoResult({}), { topics: [], skipForNow: [], coachNote: "" });
  assert.deepEqual(toParetoResult(null), { topics: [], skipForNow: [], coachNote: "" });
});

test("wrong types become empty values instead of crashing", () => {
  const result = toParetoResult({ topics: "SQL", skipForNow: 4, coachNote: { text: "hi" } });
  assert.deepEqual(result, { topics: [], skipForNow: [], coachNote: "" });
});

test("topics without a title are dropped; titles and ideas are trimmed", () => {
  const result = toParetoResult({
    topics: [
      { title: "  SQL  ", why: " Core queries ", keyIdeas: [" joins ", "", 3, "filters"], workShare: 40 },
      { title: "   ", why: "blank title", keyIdeas: [], workShare: 10 },
      "not a topic",
    ],
    skipForNow: ["  Machine learning ", "", null],
    coachNote: "  Study in order.  ",
  });
  assert.deepEqual(result.topics, [{ kept: false, title: "SQL", why: "Core queries", keyIdeas: ["joins", "filters"], workShare: 40 }]);
  assert.deepEqual(result.skipForNow, ["Machine learning"]);
  assert.equal(result.coachNote, "Study in order.");
});

test("work share is rounded and clamped to 0..100; non-numbers become null", () => {
  const share = (workShare: unknown) => toParetoTopic({ title: "T", workShare }).workShare;
  assert.equal(share(-5), 0);
  assert.equal(share(120), 100);
  assert.equal(share(33.6), 34);
  assert.equal(share("50"), null);
  assert.equal(share(Number.NaN), null);
  assert.equal(share(undefined), null);
});

test("kept is true only when stored as the boolean true", () => {
  const kept = (value: unknown) => toParetoTopic({ title: "T", kept: value }).kept;
  assert.equal(kept(true), true);
  assert.equal(kept("true"), false);
  assert.equal(kept(1), false);
  assert.equal(kept(undefined), false);
});

test("a stored list without an id is dropped", () => {
  assert.equal(toParetoList({ form: PARETO_DEFAULTS }, PARETO_DEFAULTS), null);
  assert.equal(toParetoList({ id: "   " }, PARETO_DEFAULTS), null);
  assert.equal(toParetoList("nonsense", PARETO_DEFAULTS), null);
});

test("a stored list with missing fields is filled with safe defaults", () => {
  const list = toParetoList({ id: "abc" }, PARETO_DEFAULTS);
  assert.ok(list);
  assert.equal(list.id, "abc");
  assert.equal(list.form.goal, PARETO_DEFAULTS.goal);
  assert.equal(list.form.level, PARETO_DEFAULTS.level);
  assert.deepEqual(list.result, { topics: [], skipForNow: [], coachNote: "" });
  assert.equal(list.updatedAt, new Date(0).toISOString());
  assert.equal(list.createdAt, list.updatedAt);
  assert.equal("masterSubjectId" in list, false);
});

test("a stored list keeps its subject tag and timestamps when present", () => {
  const list = toParetoList(
    { id: "abc", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: FIXED, masterSubjectId: "subject-a" },
    PARETO_DEFAULTS,
  );
  assert.ok(list);
  assert.equal(list.createdAt, "2026-01-01T00:00:00.000Z");
  assert.equal(list.updatedAt, FIXED);
  assert.equal(list.masterSubjectId, "subject-a");
});

test("over-long saved goal and level are cut to their limits; blank ones use the default", () => {
  const list = toParetoList(
    { id: "abc", form: { field: "Data", goal: "g".repeat(250), level: "   ", instructions: "x".repeat(1500) } },
    PARETO_DEFAULTS,
  );
  assert.ok(list);
  assert.equal(list.form.goal.length, 200);
  assert.equal(list.form.level, PARETO_DEFAULTS.level);
  assert.equal(list.form.instructions.length, 1000);
});

test("mergeKept: no ticked topics means the regenerated batch replaces everything", () => {
  const key = (item: { title: string }) => item.title;
  const merged = mergeKept([{ title: "Old", kept: false }], [{ title: "New", kept: true }], key);
  assert.deepEqual(merged, [{ title: "New", kept: false }]);
});
