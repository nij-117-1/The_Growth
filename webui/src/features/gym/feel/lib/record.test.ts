import { test } from "node:test";
import assert from "node:assert/strict";
import { feelRecord } from "./record";
import type { CheckIn } from "../types";

const checkIn = (id: string, createdAt: string, feeling = "Calm"): CheckIn => ({
  id,
  createdAt,
  family: "calm",
  feeling,
  intensity: 3,
  trigger: "",
  need: "",
});

let momentCount = 0;
const moment = (action: "breathe" | "wait", change: "better" | "same" | "worse") => ({
  id: `m${++momentCount}`,
  createdAt: "2026-03-01T10:00:00Z",
  family: "afraid" as const,
  action,
  change,
  before: 3,
  after: change === "better" ? 2 : 3,
});

test("empty: nothing saved gives zero, no last check-in and no help line", () => {
  assert.deepEqual(feelRecord([], { moments: [] }), { checkIns: 0, last: null, help: null });
});

test("last check-in is the newest by createdAt, whatever the input order", () => {
  const older = checkIn("a", "2026-03-01T10:00:00Z", "Calm");
  const newer = checkIn("b", "2026-03-05T10:00:00Z", "Safe");
  const record = feelRecord([older, newer], { moments: [] });
  assert.equal(record.checkIns, 2);
  assert.equal(record.last?.id, "b");
});

test("help: the action that helped most often, and never one that never helped", () => {
  const record = feelRecord([], {
    moments: [moment("wait", "same"), moment("breathe", "better"), moment("breathe", "better"), moment("breathe", "worse")],
  });
  assert.deepEqual(record.help, { title: "Slow breathing", better: 2, tried: 3 });
  assert.equal(feelRecord([], { moments: [moment("wait", "same")] }).help, null);
});
