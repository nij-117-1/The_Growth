import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeDecisions, type Decision, type Outcome } from "./decisions";
import { calibration, groupDecisions } from "./sections";

const base = { choice: "c", expect: "e", options: "", risk: "", sure: 70, createdAt: "2026-01-01T00:00:00.000Z" };
const make = (id: string, extra: Partial<Decision>): Decision => ({ ...base, id, followUp: "2026-03-01", result: null, ...extra }) as Decision;
const done = (outcome: Outcome, at: string, sure = 70): Partial<Decision> => ({ result: { at, what: "x", outcome }, sure });

test("groups: due items first by date, waiting by date, checked newest first", () => {
  const list = normalizeDecisions([
    make("late-due", { followUp: "2026-02-20" }),
    make("early-due", { followUp: "2026-02-01" }),
    make("future", { followUp: "2026-06-01" }),
    make("sooner", { followUp: "2026-04-01" }),
    make("old-check", { followUp: "2026-01-05", ...done("yes", "2026-01-06T00:00:00.000Z") }),
    make("new-check", { followUp: "2026-01-05", ...done("no", "2026-02-10T00:00:00.000Z") }),
  ]);
  const groups = groupDecisions(list, "2026-03-01");
  assert.deepEqual(groups.ready.map((d) => d.id), ["early-due", "late-due"]);
  assert.deepEqual(groups.waiting.map((d) => d.id), ["sooner", "future"]);
  assert.deepEqual(groups.checked.map((d) => d.id), ["new-check", "old-check"]);
});

test("groups: an empty journal gives empty groups", () => {
  assert.deepEqual(groupDecisions([], "2026-03-01"), { ready: [], waiting: [], checked: [] });
});

test("calibration: counts outcomes and the very-sure bucket", () => {
  const list = normalizeDecisions([
    make("a", { sure: 90, ...done("yes", "2026-01-02T00:00:00.000Z", 90) }),
    make("b", { sure: 99, ...done("no", "2026-01-03T00:00:00.000Z", 99) }),
    make("c", { sure: 50, ...done("yes", "2026-01-04T00:00:00.000Z", 50) }),
    make("d", { sure: 60 }),
  ]);
  const stats = calibration(list);
  assert.equal(stats.checked, 3);
  assert.deepEqual(stats.outcomes, { yes: 2, partly: 0, no: 1 });
  assert.deepEqual(stats.high, { total: 2, asExpected: 1 });
});

test("calibration: nothing checked gives zeros, not NaN", () => {
  assert.deepEqual(calibration([make("a", {})]), { checked: 0, outcomes: { yes: 0, partly: 0, no: 0 }, high: { total: 0, asExpected: 0 } });
});
