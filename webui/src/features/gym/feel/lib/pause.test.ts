import { test } from "node:test";
import assert from "node:assert/strict";
import { describePause, pauseHistory, strengthWord, type PauseMoment } from "./pause";

const moment = (id: string, createdAt: string, extra: Partial<PauseMoment> = {}): PauseMoment => ({
  id,
  createdAt,
  family: null,
  action: "breathe",
  change: "better",
  before: null,
  after: null,
  ...extra,
});

test("strengthWord maps 1 to 5 onto the feeling scale and rejects anything else", () => {
  assert.equal(strengthWord(1), "Very mild");
  assert.equal(strengthWord(4), "Strong");
  assert.equal(strengthWord(5), "Very strong");
  assert.equal(strengthWord(null), null);
  assert.equal(strengthWord(0), null);
  assert.equal(strengthWord(6), null);
});

test("describePause reads the strength change and the outcome", () => {
  assert.equal(describePause({ change: "better", before: 4, after: 2 }), "Strong to Mild, better");
  assert.equal(describePause({ change: "same", before: null, after: 3 }), "Now Medium, same");
  assert.equal(describePause({ change: "worse", before: 2, after: null }), "Started Mild, worse");
  assert.equal(describePause({ change: "better", before: null, after: null }), "better");
});

test("pauseHistory keeps only this page's breathe moments, newest first", () => {
  const moments = [
    moment("old", "2026-12-01T10:00:00.000Z", { change: "same" }),
    moment("matched", "2026-12-20T10:00:00.000Z", { family: "afraid" }),
    moment("other", "2026-12-21T10:00:00.000Z", { action: "wait" }),
    moment("new", "2026-12-25T10:00:00.000Z", { before: 4, after: 2 }),
    moment("mid", "2026-12-10T10:00:00.000Z"),
  ];
  const history = pauseHistory(moments);
  assert.equal(history.total, 3);
  assert.equal(history.better, 2);
  assert.deepEqual(history.entries.map((entry) => entry.id), ["new", "mid", "old"]);
  assert.deepEqual(history.entries[0], {
    id: "new",
    at: "2026-12-25T10:00:00.000Z",
    change: "better",
    before: 4,
    after: 2,
  });
});

test("pauseHistory limits the entries shown and is empty with no pauses", () => {
  const moments = [1, 2, 3, 4].map((day) => moment(`m${day}`, `2026-12-0${day}T09:00:00.000Z`));
  const history = pauseHistory(moments, 2);
  assert.equal(history.total, 4);
  assert.equal(history.entries.length, 2);
  assert.equal(history.entries[0].id, "m4");

  assert.deepEqual(pauseHistory([]), { total: 0, better: 0, entries: [] });
});
