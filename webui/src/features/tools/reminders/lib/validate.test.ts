/**
 * Tests for reminder form checks and for reading stored or submitted reminders: required fields,
 * repeat limits per unit, clock and weekday checks, and dropping malformed stored items.
 *
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/tools/reminders/lib/validate.test.ts
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { ReminderUnit } from "../types";
import {
  NAME_MAX,
  normalizeReminders,
  parseReminderInput,
  validateReminderInput,
  type ReminderInput,
} from "./validate";

function form(overrides: Partial<ReminderInput> = {}): ReminderInput {
  return {
    name: "Stretch",
    every: "2",
    unit: "hours",
    windowStart: "09:00",
    windowEnd: "21:00",
    weekdays: [1, 2, 3, 4, 5],
    ...overrides,
  };
}

describe("validateReminderInput: a good form", () => {
  test("trims the name and the clock values, and sorts and de-duplicates weekdays", () => {
    const result = validateReminderInput(form({ name: "  Water  ", windowStart: " 08:30 ", weekdays: [5, 1, 1, 3] }));
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.value.name, "Water");
    assert.equal(result.value.windowStart, "08:30");
    assert.deepEqual(result.value.weekdays, [1, 3, 5]);
    assert.equal(result.value.every, 2);
    assert.equal(result.value.unit, "hours");
  });

  test("clips a very long name to the maximum length", () => {
    const result = validateReminderInput(form({ name: "x".repeat(NAME_MAX + 20) }));
    assert.equal(result.ok && result.value.name.length, NAME_MAX);
  });
});

describe("validateReminderInput: required fields", () => {
  test("a blank name is rejected on the name field", () => {
    const result = validateReminderInput(form({ name: "   " }));
    assert.deepEqual(result, { ok: false, error: "Give the reminder a name.", field: "name" });
  });

  test("no weekdays is rejected on the weekdays field", () => {
    const result = validateReminderInput(form({ weekdays: [] }));
    assert.deepEqual(result, { ok: false, error: "Pick at least one day.", field: "weekdays" });
  });

  test("weekdays outside 0 to 6, or not whole numbers, count as no days", () => {
    const result = validateReminderInput(form({ weekdays: [7, -1, 2.5] }));
    assert.equal(result.ok, false);
    assert.equal(!result.ok && result.field, "weekdays");
  });

  const badClocks: [string, string][] = [
    ["start is not a time", "9am"],
    ["start is out of range", "24:00"],
    ["start is empty", ""],
  ];
  for (const [name, start] of badClocks) {
    test(`bad window: ${name}`, () => {
      const result = validateReminderInput(form({ windowStart: start }));
      assert.deepEqual(result, { ok: false, error: "Choose both active times.", field: "window" });
    });
  }

  test("bad window end is rejected on the window field", () => {
    const result = validateReminderInput(form({ windowEnd: "21:99" }));
    assert.equal(!result.ok && result.field, "window");
  });
});

describe("validateReminderInput: repeat limits per unit", () => {
  const limits: [ReminderUnit, number, number][] = [
    ["minutes", 5, 1440],
    ["hours", 1, 168],
    ["days", 1, 365],
  ];
  for (const [unit, min, max] of limits) {
    test(`${unit}: ${min} and ${max} are accepted`, () => {
      assert.equal(validateReminderInput(form({ unit, every: String(min) })).ok, true);
      assert.equal(validateReminderInput(form({ unit, every: String(max) })).ok, true);
    });

    test(`${unit}: ${min - 1} and ${max + 1} are rejected`, () => {
      for (const every of [String(min - 1), String(max + 1)]) {
        const result = validateReminderInput(form({ unit, every }));
        assert.equal(result.ok, false, `${every} ${unit} should be rejected`);
        assert.equal(!result.ok && result.field, "every");
      }
    });
  }

  const invalidRepeats = ["", "abc", "1.5"];
  for (const every of invalidRepeats) {
    test(`repeat ${JSON.stringify(every)} is not a whole number`, () => {
      const result = validateReminderInput(form({ every }));
      assert.equal(result.ok, false);
      assert.equal(!result.ok && result.error, "Repeat every 1 to 168 hours.");
    });
  }
});

describe("parseReminderInput: untyped request bodies", () => {
  const valid = { name: "Stretch", every: "2", unit: "hours", windowStart: "09:00", windowEnd: "21:00", weekdays: [1, "x", 3] };

  test("keeps only numeric weekdays", () => {
    assert.deepEqual(parseReminderInput(valid)?.weekdays, [1, 3]);
  });

  const broken: [string, unknown][] = [
    ["not an object", "reminder"],
    ["null", null],
    ["unknown unit", { ...valid, unit: "weeks" }],
    ["every is a number, not a string", { ...valid, every: 2 }],
    ["name missing", { ...valid, name: undefined }],
    ["window start is not a string", { ...valid, windowStart: 900 }],
    ["weekdays is not an array", { ...valid, weekdays: "1,2" }],
  ];
  for (const [name, raw] of broken) {
    test(`returns null when ${name}`, () => assert.equal(parseReminderInput(raw), null));
  }
});

describe("normalizeReminders: reading stored data", () => {
  const good = {
    id: "r1",
    name: "  Stretch  ",
    every: 2,
    unit: "hours",
    windowStart: "09:00",
    windowEnd: "21:00",
    weekdays: [1, 9, 3],
    createdAt: "2026-03-02T00:00:00.000Z",
  };

  test("non-array input gives an empty list", () => {
    assert.deepEqual(normalizeReminders({ id: "r1" }), []);
    assert.deepEqual(normalizeReminders(null), []);
  });

  test("keeps a valid item, trims the name, drops bad weekdays, and enables it by default", () => {
    const [kept] = normalizeReminders([good]);
    assert.equal(kept.name, "Stretch");
    assert.deepEqual(kept.weekdays, [1, 3]);
    assert.equal(kept.enabled, true);
    assert.equal(kept.createdAt, "2026-03-02T00:00:00.000Z");
  });

  test("keeps enabled=false as off", () => {
    assert.equal(normalizeReminders([{ ...good, enabled: false }])[0].enabled, false);
  });

  test("replaces an unreadable createdAt with the epoch", () => {
    assert.equal(normalizeReminders([{ ...good, createdAt: "soon" }])[0].createdAt, new Date(0).toISOString());
  });

  const malformed: [string, Record<string, unknown>][] = [
    ["missing id", { id: undefined }],
    ["empty id", { id: "" }],
    ["id longer than 64 characters", { id: "x".repeat(65) }],
    ["blank name", { name: "   " }],
    ["unknown unit", { unit: "weeks" }],
    ["fractional repeat", { every: 1.5 }],
    ["bad window start", { windowStart: "9:00am" }],
    ["bad window end", { windowEnd: "24:00" }],
  ];
  for (const [name, patch] of malformed) {
    test(`drops an item with ${name}`, () => {
      assert.deepEqual(normalizeReminders([{ ...good, ...patch }]), []);
    });
  }

  test("clips a stored name to the maximum length", () => {
    const [kept] = normalizeReminders([{ ...good, name: "y".repeat(NAME_MAX + 5) }]);
    assert.equal(kept.name.length, NAME_MAX);
  });

  test("skips non-object entries and keeps the valid ones", () => {
    const result = normalizeReminders([null, "text", 42, good]);
    assert.deepEqual(result.map((r) => r.id), ["r1"]);
  });
});
