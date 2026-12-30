import assert from "node:assert/strict";
import test from "node:test";
import { barFor, calls, closeBar, GRACE_SECONDS, LEVEL_CHANGES, scoreChecks, times, TOP_LEVEL, type Line } from "./ladder";

const line = (over: Partial<Line> = {}): Line => ({ id: "l1", name: "Explaining", proven: 0, open: null, history: [], ...over });
const open = { level: 1, call: false, task: "Explain DNS.", startedAt: "2026-01-01T00:00:00.000Z", submittedAt: "2026-01-01T00:01:00.000Z", response: "Names to numbers." };

test("every level changes something and never gets easier", () => {
  for (let level = 2; level <= TOP_LEVEL; level++) {
    const before = barFor(level - 1);
    const after = barFor(level);
    assert.ok(after.seconds <= before.seconds);
    assert.ok((after.maxWords ?? Infinity) <= (before.maxWords ?? Infinity));
    assert.ok(after.rules.length >= before.rules.length);
    assert.notDeepEqual({ ...after, level: 0, change: "" }, { ...before, level: 0, change: "" });
  }
});

test("barFor keeps the level on the ladder", () => {
  assert.equal(barFor(0).level, 1);
  assert.equal(barFor(99).level, TOP_LEVEL);
});

test("time and word limits are checked in code", () => {
  const bar = barFor(5);
  const all = bar.rules.map((item) => ({ id: item.id, met: true, note: "ok" }));
  const onTime = scoreChecks(bar, bar.seconds + GRACE_SECONDS, "short", all);
  assert.ok(onTime.every((check) => check.met));
  const late = scoreChecks(bar, bar.seconds + GRACE_SECONDS + 1, "word ".repeat(151), all);
  assert.deepEqual(late.filter((check) => !check.met).map((check) => check.id), ["time", "words"]);
});

test("a rule the judge skipped is not met", () => {
  const checks = scoreChecks(barFor(2), 10, "text", [{ id: "answers", met: true, note: "yes" }]);
  assert.equal(checks.find((check) => check.id === "example")?.met, false);
});

test("a clear raises the line, a miss leaves it", () => {
  const met = [{ id: "time", label: "t", met: true, note: "" }];
  const cleared = closeBar(line({ open }), met, "2026-01-01T00:02:00.000Z");
  assert.equal(cleared.proven, 1);
  assert.equal(cleared.open, null);
  assert.equal(cleared.history[0].seconds, 60);
  const missed = closeBar(line({ proven: 3, open: { ...open, level: 4 } }), [{ ...met[0], met: false }], "2026-01-01T00:02:00.000Z");
  assert.equal(missed.proven, 3);
  assert.equal(missed.history[0].cleared, false);
  assert.deepEqual(calls([...cleared.history, ...missed.history]), { saidNo: 2, clearedAnyway: 1, saidYes: 0, missedAnyway: 0 });
});

test("no checks never counts as a clear", () => {
  assert.equal(closeBar(line({ open }), [], "2026-01-01T00:02:00.000Z").proven, 0);
});

test("the level list matches the bar at each level", () => {
  assert.equal(LEVEL_CHANGES.length, TOP_LEVEL);
  for (let level = 1; level <= TOP_LEVEL; level++) {
    assert.equal(LEVEL_CHANGES[level - 1], barFor(level).change);
  }
});

test("counts read naturally in a sentence", () => {
  assert.equal(times(0), "0 times");
  assert.equal(times(1), "1 time");
  assert.equal(times(4), "4 times");
});
