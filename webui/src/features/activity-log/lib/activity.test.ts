import test from "node:test";
import assert from "node:assert/strict";
import type { ActivityEntry } from "../types";
import { addEntries, calendar, normalizeLog, removeKeys, summarize } from "./entries";
import { levelFor, score, SELF_XP_PER_DAY, xpForLevel } from "./xp";

const entry = (key: string, extra: Partial<ActivityEntry> = {}): ActivityEntry => ({
  key,
  day: "2026-03-10",
  at: null,
  source: "tasks",
  area: "discipline",
  proof: "self",
  label: "Task",
  ...extra,
});

test("the same completion counts once, also after untick and tick again", () => {
  const once = addEntries([], [entry("a")]);
  assert.equal(addEntries(once, [entry("a")]).length, 1);
  assert.equal(removeKeys(once, ["a"]).length, 0);
  assert.equal(addEntries(removeKeys(once, ["a"]), [entry("a")]).length, 1);
});

test("adding a whole history twice changes nothing", () => {
  const history = [entry("a"), entry("b", { day: "2026-03-01" })];
  const first = addEntries([], history);
  assert.deepEqual(addEntries(first, history), first);
  assert.equal(first[0].key, "b");
});

test("unusable entries are dropped", () => {
  assert.equal(normalizeLog([entry("a"), { key: "x" }, entry("b", { source: "nope" as never }), null]).length, 1);
  assert.equal(normalizeLog({}).length, 0);
});

test("self-ticked XP is capped per day, measured work is not", () => {
  const ticks = Array.from({ length: 20 }, (_, index) => entry(`t${index}`));
  assert.equal(score(ticks).total, SELF_XP_PER_DAY);
  assert.equal(score([...ticks, entry("g", { proof: "measured", area: "mind" })]).areas.mind, 30);
  assert.equal(score([...ticks, entry("next", { day: "2026-03-11" })]).total, SELF_XP_PER_DAY + 5);
});

test("level boundaries", () => {
  assert.equal(levelFor(0).level, 1);
  assert.equal(levelFor(99).level, 1);
  assert.equal(levelFor(100).level, 2);
  assert.equal(levelFor(xpForLevel(5) - 1).level, 4);
  assert.equal(levelFor(xpForLevel(5)).level, 5);
});

test("periods and calendar end today", () => {
  const log = [entry("a"), entry("b", { day: "2026-03-04" }), entry("c", { day: "2026-03-03" }), entry("d", { day: "2026-01-01" })];
  const got = summarize(log, "2026-03-10");
  assert.deepEqual([got.today, got.week, got.month], [1, 2, 3]);
  const days = calendar(log, "2026-03-10");
  assert.equal(days.at(-1)?.day, "2026-03-10");
  assert.equal(days.length, 11 * 7 + 2); // 10 March 2026 is a Tuesday
});
