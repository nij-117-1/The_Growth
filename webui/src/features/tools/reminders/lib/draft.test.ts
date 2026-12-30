// src/features/tools/reminders/lib/draft.test.ts
/** Tests for restoring the reminder form draft from browser storage. Untrusted input in, safe values out. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { previewDraft, REMINDER_DRAFT_DEFAULTS, reminderFormKey, restoreDraft } from "./draft";

test("previewDraft describes a valid draft in words and is null while it is invalid", () => {
  const valid = { ...REMINDER_DRAFT_DEFAULTS, name: "Drink water" };
  assert.equal(previewDraft(valid), "Drink water · Every 2 hours · 09:00–21:00 · Every day");
  assert.equal(previewDraft({ ...valid, name: "   " }), null);
  assert.equal(previewDraft({ ...valid, every: "0" }), null);
  assert.equal(previewDraft({ ...valid, weekdays: [] }), null);
});

test("nothing saved gives the defaults", () => {
  for (const raw of [null, undefined, "text", 42, [], ["x"]]) {
    assert.deepEqual(restoreDraft(raw), REMINDER_DRAFT_DEFAULTS, String(raw));
  }
});

test("a valid saved draft is kept as it was saved", () => {
  const saved = {
    name: "Stretch",
    every: "45",
    unit: "minutes",
    windowStart: "8:30",
    windowEnd: "18:00",
    weekdays: [1, 2, 3],
  };
  assert.deepEqual(restoreDraft(saved), {
    name: "Stretch",
    every: "45",
    unit: "minutes",
    windowStart: "08:30",
    windowEnd: "18:00",
    weekdays: [1, 2, 3],
  });
});

test("each field with the wrong type falls back on its own", () => {
  const restored = restoreDraft({ name: 7, every: "", unit: "weeks", windowStart: "noon", windowEnd: 9, weekdays: "all" });
  assert.deepEqual(restored, REMINDER_DRAFT_DEFAULTS);
});

test("weekdays keep only whole numbers from 0 to 6", () => {
  const restored = restoreDraft({ weekdays: [0, 6, 7, -1, 2.5, "3", 4] });
  assert.deepEqual(restored.weekdays, [0, 6, 4]);
});

test("a long name is cut to the name limit", () => {
  const restored = restoreDraft({ name: "n".repeat(500) });
  assert.equal(restored.name.length, 80);
});

test("an over-long repeat count is cut to four characters", () => {
  assert.equal(restoreDraft({ every: "123456" }).every, "1234");
});

test("the form key includes the owner, so users on one browser do not share drafts", () => {
  assert.notEqual(reminderFormKey("ada.example.user"), reminderFormKey("ben.example.user"));
  assert.equal(reminderFormKey("ada.example.user"), "tools-reminders-form-v1:ada.example.user");
});
