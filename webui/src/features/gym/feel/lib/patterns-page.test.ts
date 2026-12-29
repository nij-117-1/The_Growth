import assert from "node:assert/strict";
import { test } from "node:test";
import type { CheckIn } from "../types";
import { PATTERN_MINIMUM, patterns } from "./calm";
import { normalizeCheckIns } from "./checkins";
import { readInner } from "./inner-store";
import { readCheckIns, updateCheckIns } from "./store";

// 29 Mar 2026 is a Sunday (UTC). Fixed clock, so nothing depends on the real date.
const DAY = 86_400_000;
const AS_OF = "2026-03-29T12:00:00Z";
const AS_OF_MS = Date.parse(AS_OF);
const at = (daysAgo: number) => new Date(AS_OF_MS - daysAgo * DAY).toISOString();

function checkIn(id: number, createdAt: string, overrides: Partial<CheckIn> = {}): CheckIn {
  return {
    id: `c${id}`,
    createdAt,
    family: "afraid",
    feeling: "Worried",
    intensity: 3,
    trigger: "",
    need: "Rest",
    ...overrides,
  };
}

test("empty or short history gives no patterns, at and below the minimum", () => {
  assert.equal(patterns([], AS_OF), null);
  const short = Array.from({ length: PATTERN_MINIMUM - 1 }, (_, i) => checkIn(i, at(i)));
  assert.equal(patterns(short, AS_OF), null);
});

test("a check-in exactly four weeks old counts as earlier, not recent", () => {
  const list = [
    ...Array.from({ length: PATTERN_MINIMUM - 1 }, (_, i) => checkIn(i, at(i + 1), { intensity: 2 })),
    checkIn(99, at(28), { intensity: 5 }),
  ];
  const found = patterns(list, AS_OF)!;
  assert.equal(found.recent, 2);
  assert.equal(found.earlier, 5);
});

test("no weekday is named when the top family never repeats a weekday", () => {
  // Seven "afraid" check-ins on seven consecutive days hit seven different weekdays.
  // Three "sad" check-ins make ten in total, and "afraid" stays the top family.
  const afraid = Array.from({ length: 7 }, (_, i) => checkIn(i, at(i)));
  const sad = Array.from({ length: 3 }, (_, i) => checkIn(10 + i, at(7 + i), { family: "sad", feeling: "Lonely" }));
  const found = patterns([...afraid, ...sad], AS_OF)!;
  assert.equal(found.family, "Afraid");
  assert.equal(found.day, null);
  assert.equal(found.total, PATTERN_MINIMUM);
});

test("a check-in with an unreadable date does not crash the patterns and is left out of the averages", () => {
  const list = [
    ...Array.from({ length: PATTERN_MINIMUM - 1 }, (_, i) => checkIn(i, at(i + 1), { intensity: 4 })),
    checkIn(50, "not a date", { intensity: 1 }),
  ];
  const found = patterns(list, AS_OF)!;
  assert.equal(found.total, PATTERN_MINIMUM);
  assert.equal(found.recent, 4);
  assert.equal(found.earlier, null);
});

test("the most common feelings are listed by count, at most three", () => {
  // Ten check-ins. Ties keep the order they first appear in (Hurt before Flat).
  const names = ["Lonely", "Lonely", "Lonely", "Hurt", "Hurt", "Flat", "Flat", "Grieving", "Regretful", "Discouraged"];
  const list = names.map((feeling, i) => checkIn(i, at(i + 1), { family: "sad", feeling }));
  const found = patterns(list, AS_OF)!;
  assert.deepEqual(found.feelings, [
    { name: "Lonely", times: 3 },
    { name: "Hurt", times: 2 },
    { name: "Flat", times: 2 },
  ]);
});

test("each user reads only their own check-ins and calm data", async () => {
  await updateCheckIns("ada", (list) => [...list, checkIn(1, at(1))]);
  await updateCheckIns("ben", (list) => [...list, checkIn(2, at(2)), checkIn(3, at(3))]);
  assert.equal((await readCheckIns("ada")).length, 1);
  assert.equal((await readCheckIns("ben")).length, 2);
  assert.equal((await readCheckIns("cy")).length, 0);
  assert.equal((await readInner("cy")).moments.length, 0);
});

test("stored check-ins with a bad family or missing creation time are dropped before counting", () => {
  const good = { family: "calm", feeling: "Safe", intensity: 2, trigger: "", need: "" };
  const list = normalizeCheckIns([
    { ...good, id: "kept", createdAt: "2026-03-01T00:00:00Z" },
    { ...good, id: "bad-family", createdAt: "2026-03-02T00:00:00Z", family: "furious" },
    { ...good, id: "no-date" },
  ]);
  assert.deepEqual(list.map((c) => c.id), ["kept"]);
});
