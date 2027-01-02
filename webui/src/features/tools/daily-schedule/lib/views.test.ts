// src/features/tools/daily-schedule/lib/views.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { habitViewHref, parseHabitView } from "./views";

test("no view, or one we do not know, is Today", () => {
  assert.equal(parseHabitView(null), "today");
  assert.equal(parseHabitView("nope"), "today");
  assert.equal(parseHabitView("manage"), "manage");
});

test("Today keeps the bare address, the other views add ?view=", () => {
  assert.equal(habitViewHref("today"), "/tasks/daily-schedule");
  assert.equal(habitViewHref("week"), "/tasks/daily-schedule?view=week");
  assert.equal(habitViewHref("insights"), "/tasks/daily-schedule?view=insights");
  assert.equal(habitViewHref("manage"), "/tasks/daily-schedule?view=manage");
});
