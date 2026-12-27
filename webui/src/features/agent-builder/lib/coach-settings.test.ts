import assert from "node:assert/strict";
import test from "node:test";
import { addCheckIn, EMPTY_COACH_SETTINGS, goalProgress, normalizeCoachSettings, type GoalCheckIn } from "./coach-settings";

const checkIn = (percent: number, goal = "Run 5k"): GoalCheckIn => ({ percent, goal, note: "", by: "you", at: "2026-12-01" });

test("progress shows the latest estimate and the change", () => {
  const settings = addCheckIn(addCheckIn(EMPTY_COACH_SETTINGS, checkIn(20)), checkIn(35));
  assert.equal(goalProgress(settings, "Run 5k")?.percent, 35);
  assert.equal(goalProgress(settings, "Run 5k")?.change, 15);
});

test("a changed goal starts again", () => {
  assert.equal(goalProgress(addCheckIn(EMPTY_COACH_SETTINGS, checkIn(80)), "Run 10k"), null);
});

test("damaged data is repaired", () => {
  const settings = normalizeCoachSettings({ name: 5, checkIns: [{ percent: 140 }, { percent: "a" }, null] });
  assert.equal(settings.name, "");
  assert.deepEqual(settings.checkIns.map((item) => item.percent), [100]);
});

test("only the newest check-ins are kept", () => {
  let settings = EMPTY_COACH_SETTINGS;
  for (let n = 0; n < 30; n += 1) settings = addCheckIn(settings, checkIn(n));
  assert.equal(settings.checkIns.length, 20);
  assert.equal(settings.checkIns.at(-1)?.percent, 29);
});
