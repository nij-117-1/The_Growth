import assert from "node:assert/strict";
import { test } from "node:test";
import { DECISION_LIMIT, isReady, normalizeDecisions } from "./decisions";

const valid = { id: "abcd1234", choice: "Take the course", expect: "Attend 3 classes", followUp: "2026-03-01", result: null, sure: 70 };

test("happy path: a valid stored decision is kept with its fields", () => {
  const [d] = normalizeDecisions([valid]);
  assert.equal(d.choice, "Take the course");
  assert.equal(d.followUp, "2026-03-01");
  assert.equal(isReady(d, "2026-03-01"), true);
});

test("empty state: nothing stored gives an empty list", () => {
  assert.deepEqual(normalizeDecisions(undefined), []);
  assert.deepEqual(normalizeDecisions([]), []);
});

test("error path: malformed stored entries are dropped, not shown", () => {
  assert.deepEqual(normalizeDecisions("not a list"), []);
  assert.deepEqual(normalizeDecisions([{ ...valid, followUp: "next week" }, { ...valid, expect: 5 }]), []);
});

test("the journal keeps at most DECISION_LIMIT entries", () => {
  const many = Array.from({ length: DECISION_LIMIT + 5 }, (_, i) => ({ ...valid, id: `id-${String(i).padStart(4, "0")}` }));
  assert.equal(normalizeDecisions(many).length, DECISION_LIMIT);
});
