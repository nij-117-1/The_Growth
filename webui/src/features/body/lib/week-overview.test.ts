import assert from "node:assert/strict";
import { test } from "node:test";
import { areasLoggedToday, emptyDoc, weekOverview } from "./body";

test("the week runs seven days, oldest first, ending today", () => {
  const days = weekOverview(emptyDoc(), "2026-12-30");
  assert.equal(days.length, 7);
  assert.equal(days[0].date, "2026-12-24");
  assert.equal(days[6].date, "2026-12-30");
  assert.equal(days[6].weekday, "Wed");
});

test("each day counts what was logged on that date only", () => {
  const doc = {
    ...emptyDoc(),
    nights: [{ date: "2026-12-29", bed: "23:00", wake: "07:00", quality: null }],
    water: [{ date: "2026-12-30", glasses: 4 }],
    plate: [{ date: "2026-12-28", ids: ["veg", "protein"] }],
    moves: [
      { id: "a", date: "2026-12-30", kind: "walk" as const, minutes: 20 },
      { id: "b", date: "2026-12-30", kind: "strength" as const, minutes: 15 },
      { id: "c", date: "2026-12-23", kind: "walk" as const, minutes: 99 },
    ],
  };
  const days = weekOverview(doc, "2026-12-30");
  const byDate = Object.fromEntries(days.map((day) => [day.date, day]));
  assert.equal(byDate["2026-12-29"].sleep, true);
  assert.equal(byDate["2026-12-30"].sleep, false);
  assert.equal(byDate["2026-12-30"].glasses, 4);
  assert.equal(byDate["2026-12-30"].minutes, 35);
  assert.equal(byDate["2026-12-28"].habits, 2);
  assert.equal(days.some((day) => day.minutes === 99), false, "entries outside the week are not counted");
});

test("today counts areas with something logged", () => {
  const doc = { ...emptyDoc(), water: [{ date: "2026-12-30", glasses: 1 }], moves: [{ id: "a", date: "2026-12-30", kind: "walk" as const, minutes: 5 }] };
  const today = weekOverview(doc, "2026-12-30").at(-1);
  assert.ok(today);
  assert.equal(areasLoggedToday(today), 2);
  assert.equal(areasLoggedToday(weekOverview(emptyDoc(), "2026-12-30").at(-1)!), 0);
});
