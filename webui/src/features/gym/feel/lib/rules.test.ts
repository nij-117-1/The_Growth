import { test } from "node:test";
import assert from "node:assert/strict";
import type { CheckIn } from "../types";
import { checkInSchema } from "../types";
import { PATTERN_MINIMUM, matchAction, patterns, whatHelps } from "./calm";
import { normalizeCheckIns } from "./checkins";

const DAY = 86_400_000;
const AS_OF = Date.parse("2026-03-29T12:00:00Z");
const at = (daysAgo: number) => new Date(AS_OF - daysAgo * DAY).toISOString();

function checkIn(id: number, daysAgo: number, overrides: Partial<CheckIn> = {}): CheckIn {
  return {
    id: `c${id}`,
    createdAt: at(daysAgo),
    family: "afraid",
    feeling: "Worried",
    intensity: 3,
    trigger: "",
    need: "Rest",
    ...overrides,
  };
}

test("a feeling family maps to one action, with strength deciding for anger and sadness", () => {
  const cases: [Parameters<typeof matchAction>, string][] = [
    [["angry", 4], "wait"],
    [["angry", 3], "unhook"],
    [["sad", 5], "ground"],
    [["sad", 1], "reach"],
    [["happy", 2], "savour"],
    [["calm", 5], "savour"],
    [["unsure", 3], "ground"],
  ];
  for (const [args, expected] of cases) assert.equal(matchAction(...args), expected, JSON.stringify(args));
});

test("patterns split recent and earlier four-week windows, and leave earlier null when empty", () => {
  const list = Array.from({ length: PATTERN_MINIMUM }, (_, i) => checkIn(i, i + 1, { intensity: i < 5 ? 2 : 4 }));
  const found = patterns(list, new Date(AS_OF).toISOString())!;
  assert.equal(found.recent, 3);
  assert.equal(found.earlier, null);

  const older = [...list, ...Array.from({ length: 2 }, (_, i) => checkIn(100 + i, 30 + i, { intensity: 5 }))];
  const later = patterns(older, new Date(AS_OF).toISOString())!;
  assert.equal(later.earlier, 5);
  assert.equal(later.total, PATTERN_MINIMUM + 2);
});

test("patterns name the family and the weekday when it repeats", () => {
  // Every check-in is exactly a week apart, so they all fall on the same weekday (29 Mar 2026 is a Sunday).
  const weekly = Array.from({ length: PATTERN_MINIMUM }, (_, i) => checkIn(i, 7 * i, { family: "sad", feeling: "Lonely" }));
  const found = patterns(weekly, new Date(AS_OF).toISOString())!;
  assert.equal(found.family, "Sad");
  assert.equal(found.day, "Sundays");
  assert.equal(found.feelings[0].name, "Lonely");
});


test("what helps counts only rated moments in the averages", () => {
  const base = { family: null, action: "reach" as const };
  const [only] = whatHelps([
    { ...base, change: "same", before: 2, after: 2 },
    { ...base, change: "better", before: null, after: null },
    { ...base, change: "worse", before: 5, after: 3 },
  ]);
  assert.deepEqual(only, { action: "reach", tried: 3, better: 1, before: 3.5, after: 2.5 });
});

test("check-in schema refuses a feeling that belongs to another family", () => {
  const input = { family: "happy", feeling: "Lonely", intensity: 2, trigger: "", need: "" };
  assert.equal(checkInSchema.safeParse(input).success, false);
  assert.equal(checkInSchema.safeParse({ ...input, feeling: "Glad" }).success, true);
  assert.equal(checkInSchema.safeParse({ ...input, feeling: "Glad", intensity: 6 }).success, false);
  assert.equal(checkInSchema.safeParse({ ...input, feeling: "Glad", intensity: 0 }).success, false);
});

test("stored check-ins with an invalid feeling or missing id are dropped", () => {
  const good = { family: "calm", feeling: "Safe", intensity: 1, trigger: "", need: "" };
  const list = normalizeCheckIns([
    { ...good, id: "bad-feeling", createdAt: "2026-03-01T00:00:00Z", feeling: "Lonely" },
    { ...good, createdAt: "2026-03-02T00:00:00Z" },
    { ...good, id: "kept", createdAt: "2026-03-03T00:00:00Z" },
  ]);
  assert.deepEqual(list.map((c) => c.id), ["kept"]);
});
