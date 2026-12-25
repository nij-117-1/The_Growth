import test from "node:test";
import assert from "node:assert/strict";
import { addDays, categoryTrends, habitCounts, habitsOf, isDue, mergeById, needsCheck, negotiationItem, planSchema, validItems, type NegotiationItem, type Plan, type Promised, type SavedTalk } from "./model";

test("days and follow-ups", () => {
  assert.equal(addDays("2026-12-31", 2), "2027-01-02");
  const plan = { doneDay: null, followUpDay: "2026-05-02" } as Plan;
  assert.equal(isDue(plan, "2026-05-01"), false);
  assert.equal(isDue(plan, "2026-05-02"), true);
  assert.equal(isDue({ ...plan, doneDay: "2026-05-02" }, "2026-05-03"), false);
  assert.equal(planSchema.safeParse({ about: " ", calm: "", them: "", say: "", agree: "", followUpDay: "2026-01-01" }).success, false);
});

test("habits are clues from the words", () => {
  assert.deepEqual(habitsOf(["You never help"]), { asked: false, noBlame: false, named: false });
  assert.deepEqual(habitsOf(["I feel stuck. Can we agree a time?"]), { asked: true, noBlame: true, named: true });
  const talk = { habits: { asked: true, noBlame: false, named: true } } as SavedTalk;
  assert.deepEqual(habitCounts([talk, talk]).map((h) => [h.count, h.of]), [[2, 2], [0, 2], [2, 2]]);
});

test("promises are checked weekly while open", () => {
  const item = { status: "open", checkedDay: "2026-01-01" } as Promised;
  assert.equal(needsCheck(item, "2026-01-07"), false);
  assert.equal(needsCheck(item, "2026-01-08"), true);
  assert.equal(needsCheck({ ...item, status: "kept" }, "2026-02-01"), false);
});

test("history drops bad records, merges by id and shows trends", () => {
  const cat = { preparation: 4, communication: 4, strategy: 4, listening: 4, problem_solving: 4, flexibility: 4 };
  const base: NegotiationItem = { id: "a", title: "t", domain: "d", difficulty: "beginner", score: 40, reviewCount: 0, endedAt: "2026-01-01", categories: cat };
  assert.equal(validItems(negotiationItem, [base, { id: "x" }, null]).length, 1);
  const later = { ...base, id: "b", endedAt: "2026-02-01", categories: { ...cat, listening: 7 } };
  const merged = mergeById([later], [base, { ...later, score: 1 }], (i) => i.endedAt);
  assert.deepEqual(merged.map((i) => [i.id, i.score]), [["b", 40], ["a", 40]]);
  assert.deepEqual(categoryTrends(merged).find((t) => t.key === "listening"), { key: "listening", label: "listening", from: 4, to: 7 });
  assert.deepEqual(categoryTrends([base]), []);
});
