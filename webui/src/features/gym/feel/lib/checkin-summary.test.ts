import { test } from "node:test";
import assert from "node:assert/strict";
import { repeatCheckIn, summariseCheckIns } from "./checkin-summary";
import type { CheckIn } from "../types";

const NOW = "2026-03-10T12:00:00.000Z";

const entry = (id: string, createdAt: string, family: CheckIn["family"] = "calm", feeling = "Calm"): CheckIn => ({
  id,
  createdAt,
  family,
  feeling,
  intensity: 3,
  trigger: "",
  need: "",
});

test("empty history gives zeros and no most-often family", () => {
  assert.deepEqual(summariseCheckIns([], NOW), { total: 0, thisWeek: 0, mostOften: null });
});

test("this week counts only the seven days up to now, not older or future entries", () => {
  const list = [
    entry("a", "2026-03-10T08:00:00.000Z"),
    entry("b", "2026-03-03T12:00:00.000Z"),
    entry("c", "2026-03-03T12:00:01.000Z"),
    entry("d", "2026-02-01T12:00:00.000Z"),
    entry("e", "2026-03-11T12:00:00.000Z"),
  ];
  const summary = summariseCheckIns(list, NOW);
  assert.equal(summary.total, 5);
  assert.equal(summary.thisWeek, 2);
});

test("most often is the family chosen most, with its label, and ties go to the earlier family", () => {
  const list = [
    entry("a", "2026-03-01T00:00:00.000Z", "afraid", "Nervous"),
    entry("b", "2026-03-02T00:00:00.000Z", "afraid", "Worried"),
    entry("c", "2026-03-03T00:00:00.000Z", "sad", "Lonely"),
  ];
  assert.equal(summariseCheckIns(list, NOW).mostOften, "Afraid");
  const tie = [entry("a", "2026-03-01T00:00:00.000Z", "sad", "Lonely"), entry("b", "2026-03-02T00:00:00.000Z", "happy", "Glad")];
  assert.equal(summariseCheckIns(tie, NOW).mostOften, "Happy");
});

test("an unreadable date is left out of the week count but still counted in total", () => {
  const summary = summariseCheckIns([entry("a", "not a date")], NOW);
  assert.equal(summary.total, 1);
  assert.equal(summary.thisWeek, 0);
});

test("repeat keeps the feeling, family and strength, and clears the situation and the need", () => {
  const prefill = repeatCheckIn({ family: "afraid", feeling: "Nervous", intensity: 4 });
  assert.deepEqual(prefill, { family: "afraid", feeling: "Nervous", intensity: 4, trigger: "", need: "" });
});
