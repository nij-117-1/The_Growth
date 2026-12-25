/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/growth/lib/links.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { CareerPath } from "../../path/types";
import { finishedIn, isListed, lastSevenDays, pathLink, sessionsIn, weekRange } from "./links";

const check = (text: string, done = false) => ({ id: text, text, done });
const path = {
  goal: "Run 800 m",
  field: "Running",
  stageId: "b",
  stages: [
    { id: "a", title: "Start", summary: "", checkpoints: [check("Join a club", true)] },
    { id: "b", title: "Build", summary: "", checkpoints: [check("Run 3 km", true), check("Time an 800 m")] },
  ],
} as CareerPath;

test("path link counts all stages and offers only the current stage's open checkpoints", () => {
  assert.deepEqual(pathLink(path), {
    goal: "Run 800 m",
    field: "Running",
    stageTitle: "Build",
    openCheckpoints: ["Time an 800 m"],
    done: 2,
    total: 3,
  });
  assert.equal(pathLink({ ...path, stages: [] }).stageTitle, null);
});

test("wording differences do not make a duplicate", () => {
  assert.equal(isListed("Time an 800 m", ["  time an  800 M. "]), true);
  assert.equal(isListed("x".repeat(130), ["x".repeat(120)], 120), true);
  assert.equal(isListed("Time a mile", ["Time an 800 m"]), false);
});

test("week and rolling ranges cross month and year ends", () => {
  assert.deepEqual(weekRange("2026-12-28"), { from: "2026-12-28", to: "2027-01-03" });
  assert.deepEqual(lastSevenDays(new Date(2027, 0, 2)), { from: "2026-12-27", to: "2027-01-02" });
});

test("only things inside the week count", () => {
  const range = weekRange("2026-12-21");
  const items = [new Date(2026, 11, 20, 23), new Date(2026, 11, 21, 1), new Date(2026, 11, 27, 23)].map((d) => d.toISOString());
  assert.equal(finishedIn([...items, null, "junk"], (item) => item, range).length, 2);
  const done = [{ date: "2026-12-20" }, { date: "2026-12-22" }, { date: "2026-12-22" }];
  assert.deepEqual(sessionsIn(done, range), { sessions: 2, days: 1 });
});
