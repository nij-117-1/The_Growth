// src/features/gym/journey/lib/journey.test.ts
/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/gym/journey/lib/journey.test.ts')" */
import { test } from "node:test";
import assert from "node:assert/strict";
import { rankExercises, type Candidate, type PickContext } from "./pick";
import { normalizeProfile } from "./profile";
import { beforeAndAfter, countByApp, daysPractised, formatDay, weekDays } from "./progress";

const list: Candidate[] = [
  { id: "create-a", app: "create", minutes: 10 },
  { id: "create-b", app: "create", minutes: 10 },
  { id: "think-a", app: "think", minutes: 8 },
  { id: "feel-long", app: "feel", minutes: 30 },
];
const context: PickContext = { today: "2026-12-25", goals: [], minutes: null, history: [] };
const ids = (change: Partial<PickContext> = {}) => rankExercises(list, { ...context, ...change }).map((item) => item.id);

test("same input gives the same order and keeps every exercise", () => {
  assert.deepEqual(ids(), ids());
  assert.deepEqual([...ids()].sort(), list.map((item) => item.id).sort());
});

test("an empty catalog gives nothing", () => {
  assert.deepEqual(rankExercises([], context), []);
});

test("goals come first and too long goes last", () => {
  assert.equal(ids({ goals: ["think"] })[0], "think-a");
  assert.equal(ids()[3], "feel-long");
});

test("what was just done moves down", () => {
  const history = [{ exerciseId: "think-a", app: "think" as const, day: "2026-12-24" }];
  assert.ok(ids({ history })[0].startsWith("create-"));
});

test("done today goes to the end", () => {
  const history = [{ exerciseId: "create-a", app: "create" as const, day: "2026-12-25" }];
  assert.equal(ids({ goals: ["create"], history }).at(-1), "create-a");
});

test("week starts on Monday and counts each day once", () => {
  const days = weekDays("2026-12-27");
  assert.equal(days[0], "2026-12-21");
  assert.equal(days[6], "2026-12-27");
  assert.equal(daysPractised([{ day: "2026-12-21" }, { day: "2026-12-21" }, { day: "2026-12-20" }], days), 1);
  assert.equal(formatDay("2026-01-05"), "5 Jan 2026");
});

test("counts by app and pairs first with latest", () => {
  assert.equal(countByApp([{ app: "feel" }, { app: "feel" }]).feel, 2);
  const pairs = beforeAndAfter([
    { exerciseId: "x", createdAt: "2026-03-01" },
    { exerciseId: "x", createdAt: "2026-01-01" },
    { exerciseId: "x", createdAt: "2026-02-01" },
    { exerciseId: "once", createdAt: "2026-02-01" },
  ]);
  assert.equal(pairs.length, 1);
  assert.equal(pairs[0].first.createdAt, "2026-01-01");
  assert.equal(pairs[0].latest.createdAt, "2026-03-01");
});

test("profile is cleaned", () => {
  assert.equal(normalizeProfile(null), null);
  assert.deepEqual(normalizeProfile({ goals: ["feel", "nope"], field: " oboe ", minutes: 7 }), {
    goals: ["feel"],
    field: "oboe",
    minutes: null,
  });
});
