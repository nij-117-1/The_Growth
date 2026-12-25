import test from "node:test";
import assert from "node:assert/strict";
import { bodyToday, buildSession, defaultMinutes, nextCheckpoint, normalizeTodayDoc, phaseFor, weekOf } from "./plan";

const day = { date: "2026-03-04", sleepHours: 8, soreness: 1, energy: 4, stress: 1, sessionMinutes: null, effort: null, pain: false, note: "" };
const done = (date: string) => ({ date, pathId: "p", checkpointId: "c", minutes: 20 });
const base = { pack: "general", phase: "practise", topic: "Cook a sauce", minutes: 60, level: "normal" } as const;

test("the next unticked checkpoint is picked", () => {
  assert.equal(nextCheckpoint(null), null);
  assert.equal(nextCheckpoint({ checkpoints: [{ id: "a", text: "a", done: true }, { id: "b", text: "b", done: false }] })?.id, "b");
});

test("the phase moves on with earlier days only", () => {
  assert.equal(phaseFor([], "c", "2026-03-04"), "learn");
  assert.equal(phaseFor([done("2026-03-04")], "c", "2026-03-04"), "learn");
  assert.equal(phaseFor([done("2026-03-02")], "c", "2026-03-04"), "practise");
  assert.equal(phaseFor([done("2026-03-01"), done("2026-03-02"), done("2026-03-03")], "c", "2026-03-04"), "learn");
});

test("blocks add up to the session, and hard days are shortened", () => {
  for (const minutes of [20, 40, 60] as const) {
    const session = buildSession({ ...base, minutes });
    assert.equal(session.blocks.reduce((sum, block) => sum + block.minutes, 0), minutes);
    assert.ok(session.blocks.every((block) => block.minutes > 0));
  }
  assert.equal(buildSession({ ...base, level: "easy" }).minutes, 30);
  assert.equal(buildSession({ ...base, level: "rest" }).minutes, 20);
  assert.equal(buildSession({ ...base, pack: "sport", level: "rest" }).name, "Rest day");
});

test("topic words pick a better practice tool", () => {
  assert.equal(buildSession({ ...base, topic: "Pass the interview" }).tool.href, "/practice/interview");
  assert.equal(buildSession(base).tool.href, "/practice/practice-log");
});

test("only a fresh body log counts", () => {
  assert.equal(bodyToday([{ ...day, date: "2026-03-01", pain: true }], "2026-03-04").level, "unknown");
  assert.equal(bodyToday([{ ...day, date: "2026-03-05", pain: true }], "2026-03-04").level, "unknown");
  const tired = bodyToday([{ ...day, date: "2026-03-03" }, { ...day, sleepHours: 5 }], "2026-03-04");
  assert.equal(tired.level, "easy");
  assert.deepEqual(tired.reasons, ["you slept less than 6 hours"]);
});

test("the week starts on Monday and bad records are dropped", () => {
  const week = weekOf([done("2026-03-02")], "2026-03-08");
  assert.equal(week[0].date, "2026-03-02");
  assert.equal(week[0].trained, true);
  assert.equal(week[6].isToday, true);
  assert.deepEqual(normalizeTodayDoc({ done: [null, { date: 1 }], detail: {} }), { done: [], detail: null });
  assert.equal(defaultMinutes(null), 40);
  assert.equal(defaultMinutes(2), 20);
  assert.equal(defaultMinutes(20), 60);
});
