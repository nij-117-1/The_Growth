import assert from "node:assert/strict";
import { test } from "node:test";
import { goalGap, nightBars, setTick, usualTimes } from "./sleep-view";
import { normalizeBody } from "./body";

const TODAY = "2026-12-25";
const night = (date: string, bed: string, wake: string) => ({ date, bed, wake, quality: null });

test("no nights means no usual times", () => {
  assert.equal(usualTimes([]), null);
});

test("usual bedtime works across midnight: 23:00, 23:30 and 00:30 give 23:30", () => {
  const nights = [night("2026-12-20", "23:00", "06:30"), night("2026-12-21", "23:30", "06:30"), night("2026-12-22", "00:30", "07:30")];
  assert.deepEqual(usualTimes(nights), { bed: "23:30", wake: "06:30" });
});

test("two nights average their bedtimes: 22:00 and 23:00 give 22:30", () => {
  const nights = [night("2026-12-20", "22:00", "06:00"), night("2026-12-21", "23:00", "07:00")];
  assert.deepEqual(usualTimes(nights), { bed: "22:30", wake: "06:30" });
});

test("only the seven most recent nights count", () => {
  const old = Array.from({ length: 7 }, (_, i) => night(`2026-12-${String(10 + i).padStart(2, "0")}`, "03:00", "11:00"));
  const recent = Array.from({ length: 7 }, (_, i) => night(`2026-12-${String(20 + i).padStart(2, "0")}`, "22:00", "06:00"));
  assert.deepEqual(usualTimes([...old, ...recent]), { bed: "22:00", wake: "06:00" });
});

test("bars: 28 days oldest first, ending today, with gaps for missing nights", () => {
  const bars = nightBars([night(TODAY, "23:00", "06:30"), night("2026-12-20", "23:00", "05:00")], TODAY);
  assert.equal(bars.length, 28);
  assert.equal(bars[0].date, "2026-11-28");
  assert.equal(bars[27].date, TODAY);
  assert.equal(bars[27].hours, 7.5);
  assert.equal(bars[22].hours, 6);
  assert.equal(bars[26].hours, null);
});

test("bars: nights older than 28 days are not shown", () => {
  const bars = nightBars([night("2025-11-01", "23:00", "06:00")], TODAY);
  assert.ok(bars.every((bar) => bar.hours === null));
});

test("goal gap reads plainly", () => {
  assert.equal(goalGap(7, 7), "Meets your 7-hour goal.");
  assert.equal(goalGap(8, 7), "Meets your 7-hour goal.");
  assert.equal(goalGap(6.5, 7), "0.5 hours under your 7-hour goal.");
  assert.equal(goalGap(6.75, 7), "0.25 hours under your 7-hour goal.");
});

test("ticks: adding is idempotent, removing keeps the order, other days stay", () => {
  const once = setTick([{ date: "2026-12-24", ids: ["calm"] }], TODAY, "lights", true);
  const twice = setTick(once, TODAY, "lights", true);
  assert.deepEqual(twice, [{ date: TODAY, ids: ["lights"] }, { date: "2026-12-24", ids: ["calm"] }]);
  const unticked = setTick(setTick(twice, TODAY, "screens", true), TODAY, "lights", false);
  assert.deepEqual(unticked[0], { date: TODAY, ids: ["screens"] });
});

test("stored wind-down ticks keep only well-formed days and known steps", () => {
  const doc = normalizeBody({
    windDown: [
      { date: TODAY, ids: ["screens", "lights"] },
      { date: TODAY, ids: ["not-a-step"] },
      { date: "yesterday", ids: [] },
      "junk",
    ],
  });
  assert.deepEqual(doc.windDown, [{ date: TODAY, ids: ["screens", "lights"] }]);
});
