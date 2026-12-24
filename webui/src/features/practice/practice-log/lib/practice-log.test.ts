/**
 * Tests for the Practice Log pure logic. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/practice-log/lib/practice-log.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, dayNumber, isValidDay, localDay, weekStartOf } from "./dates";
import { computeInsights, overloadNote, streaks, weeklySeries } from "./insights";
import { carryOver, normalizeSession, validateSessionInput } from "./sessions";
import { buildPracticeSummary } from "./summary-calc";
import {
  createTimer,
  describeConfig,
  displaySeconds,
  formatClock,
  minutesForLog,
  pauseTimer,
  sanitizeConfig,
  segments,
  settleTimer,
  startTimer,
  viewTimer,
} from "./timer";
import type { PracticeSession, WeekStat } from "../types";

function session(date: string, minutes = 30, effort = 5, id = `${date}-${minutes}`): PracticeSession {
  return { id, date, subject: "Thai boxing", minutes, focus: "", type: "drill", effort, feel: 3, notes: "", createdAt: `${date}T10:00:00.000Z`, updatedAt: `${date}T10:00:00.000Z` };
}

// 2026-12-21 is a Monday.
const TODAY = "2026-12-21";

test("dates: validation, week start, add days", () => {
  assert.equal(isValidDay("2026-02-29"), false);
  assert.equal(isValidDay("2028-02-29"), true);
  assert.equal(isValidDay("2026-1-1"), false);
  assert.equal(weekStartOf("2026-12-21"), "2026-12-21");
  assert.equal(weekStartOf("2026-12-27"), "2026-12-21");
  assert.equal(weekStartOf("2026-12-20"), "2026-12-14");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(dayNumber("1970-01-02"), 1);
  assert.equal(localDay(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
});

test("weeklySeries gives 8 weeks, oldest first, with empty weeks", () => {
  const weeks = weeklySeries([session("2026-12-21", 40, 6), session("2026-12-22", 20, 8), session("2026-12-14", 60)], "2026-12-23");
  assert.equal(weeks.length, 8);
  assert.equal(weeks[7].weekStart, "2026-12-21");
  assert.equal(weeks[7].minutes, 60);
  assert.equal(weeks[7].sessions, 2);
  assert.equal(weeks[7].avgEffort, 7);
  assert.equal(weeks[6].minutes, 60);
  assert.equal(weeks[0].minutes, 0);
  assert.equal(weeks[0].avgEffort, null);
});

test("streaks: current survives until end of today, longest is kept, same-day sessions count once", () => {
  const list = [session("2026-12-20"), session("2026-12-19"), session("2026-12-19", 10), session("2026-12-18"), session("2026-12-10"), session("2026-12-09")];
  assert.deepEqual(streaks(list, TODAY), { current: 3, longest: 3 });
  // Nothing today and nothing yesterday: current streak is over.
  assert.deepEqual(streaks(list, "2026-12-22"), { current: 0, longest: 3 });
  assert.deepEqual(streaks([session("2026-12-21")], TODAY), { current: 1, longest: 1 });
  assert.deepEqual(streaks([], TODAY), { current: 0, longest: 0 });
});

function week(minutes: number, sessions: number, avgEffort: number | null, weekStart = "2026-01-01"): WeekStat {
  return { weekStart, minutes, sessions, avgEffort };
}

test("overloadNote fires on a sharp minutes or effort jump, and stays quiet otherwise", () => {
  assert.match(overloadNote([week(100, 3, 5), week(200, 4, 5)])!, /up from 100 min/);
  assert.equal(overloadNote([week(100, 3, 5), week(120, 4, 5)]), null);
  // Previous week too small to be a baseline.
  assert.equal(overloadNote([week(20, 1, 5), week(90, 3, 5)]), null);
  assert.match(overloadNote([week(100, 3, 4), week(100, 3, 7)])!, /effort/);
  // One session is not a trend.
  assert.equal(overloadNote([week(100, 3, 4), week(50, 1, 9)]), null);
  // Calm current week, but last week jumped.
  assert.match(overloadNote([week(100, 3, 5), week(200, 4, 5), week(30, 1, 5)])!, /^Last week/);
  assert.equal(overloadNote([]), null);
});

test("computeInsights: target ratio from hoursPerWeek, none when unset", () => {
  const list = [session("2026-12-21", 90), session("2026-12-22", 30)];
  const withTarget = computeInsights(list, "2026-12-22", 4);
  assert.equal(withTarget.weeklyTargetMinutes, 240);
  assert.equal(withTarget.targetRatio, 0.5);
  assert.equal(withTarget.totalSessions, 2);
  assert.equal(computeInsights(list, "2026-12-22", undefined).targetRatio, null);
  assert.equal(computeInsights(list, "2026-12-22", 0).weeklyTargetMinutes, null);
});

test("buildPracticeSummary windows and shape", () => {
  const list = [session("2026-12-21", 30), session("2026-12-15", 45), session("2026-12-14", 10), session("2026-11-25", 60), session("2026-10-01", 99)];
  const s = buildPracticeSummary(list, TODAY);
  assert.equal(s.totalMinutesLast7Days, 75); // 12-15 .. 12-21
  assert.equal(s.sessionsLast7Days, 2);
  assert.equal(s.totalMinutesLast30Days, 145); // 11-22 .. 12-21
  assert.equal(s.lastSessionAt, "2026-12-21");
  assert.equal(s.weeklyMinutesSeries.length, 8);
  assert.deepEqual(s.weeklyMinutesSeries[7], { weekStart: "2026-12-21", minutes: 30 });
  assert.deepEqual(Object.keys(s).sort(), ["currentStreakDays", "lastSessionAt", "longestStreakDays", "sessionsLast7Days", "totalMinutesLast30Days", "totalMinutesLast7Days", "weeklyMinutesSeries"]);
  const empty = buildPracticeSummary([], TODAY);
  assert.equal(empty.lastSessionAt, null);
  assert.equal(empty.totalMinutesLast7Days, 0);
});

test("validateSessionInput accepts good input and rejects bad input", () => {
  const good = { date: "2026-12-20", subject: " Thai boxing ", minutes: "45", focus: "Teep", type: "drill", effort: 7, feel: 4, notes: "ok" };
  const ok = validateSessionInput(good, TODAY);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.subject, "Thai boxing");
    assert.equal(ok.value.minutes, 45);
  }
  assert.equal(validateSessionInput({ ...good, date: "2026-12-22" }, TODAY).ok, false);
  assert.equal(validateSessionInput({ ...good, minutes: 0 }, TODAY).ok, false);
  assert.equal(validateSessionInput({ ...good, minutes: 601 }, TODAY).ok, false);
  assert.equal(validateSessionInput({ ...good, effort: 11 }, TODAY).ok, false);
  assert.equal(validateSessionInput({ ...good, feel: 0 }, TODAY).ok, false);
  assert.equal(validateSessionInput({ ...good, type: "nap" }, TODAY).ok, false);
  assert.equal(validateSessionInput({ ...good, subject: "  " }, TODAY).ok, false);
  assert.equal(validateSessionInput(null, TODAY).ok, false);
});

test("normalizeSession drops junk and repairs odd fields", () => {
  assert.equal(normalizeSession({ id: "a", date: "nope", minutes: 5 }), null);
  assert.equal(normalizeSession({ id: "a", date: "2026-12-01", minutes: 0 }), null);
  const s = normalizeSession({ id: "a", date: "2026-12-01", minutes: 20, effort: 99, type: "x", masterSubjectId: "m1", debrief: { keep: "k" } })!;
  assert.equal(s.effort, 5);
  assert.equal(s.type, "drill");
  assert.equal(s.masterSubjectId, "m1");
  assert.equal(s.debrief?.keep, "k");
});

const BOXING = { rounds: 3, workSec: 180, restSec: 60 };

test("timer: segments for 3 x 3 min with 60 s rest", () => {
  const segs = segments(BOXING);
  assert.deepEqual(segs.map((s) => `${s.phase}${s.round}`), ["work1", "rest1", "work2", "rest2", "work3"]);
  assert.equal(segs.reduce((a, s) => a + s.durationMs, 0), 3 * 180_000 + 2 * 60_000);
});

test("timer: phases follow timestamps, including a big gap between ticks", () => {
  const t0 = 1_000_000;
  const state = startTimer(createTimer(BOXING), t0);
  let v = viewTimer(state, t0 + 1_000);
  assert.equal(v.phase, "work");
  assert.equal(v.round, 1);
  assert.equal(displaySeconds(v.segmentRemainingMs), 179);
  v = viewTimer(state, t0 + 190_000); // 10 s into rest 1
  assert.equal(v.phase, "rest");
  assert.equal(v.round, 1);
  assert.equal(v.segmentRemainingMs, 50_000);
  // The tab slept for 7 minutes with no ticks: the next look is still right.
  v = viewTimer(state, t0 + 7 * 60_000); // 420 s: work1 0-180, rest 180-240, work2 240-420 ends exactly
  assert.equal(v.phase, "rest");
  assert.equal(v.round, 2);
  v = viewTimer(state, t0 + 430_000);
  assert.equal(v.phase, "rest");
  assert.equal(v.round, 2);
  v = viewTimer(state, t0 + 500_000);
  assert.equal(v.phase, "work");
  assert.equal(v.round, 3);
  assert.equal(v.totalRemainingMs, 3 * 180_000 + 2 * 60_000 - 500_000);
});

test("timer: pause stops the clock and resume continues", () => {
  const t0 = 5_000;
  let s = startTimer(createTimer({ rounds: 1, workSec: 60, restSec: 0 }), t0);
  s = pauseTimer(s, t0 + 20_000);
  assert.equal(s.status, "paused");
  assert.equal(viewTimer(s, t0 + 999_999).elapsedMs, 20_000);
  s = startTimer(s, t0 + 100_000);
  assert.equal(viewTimer(s, t0 + 110_000).elapsedMs, 30_000);
  assert.equal(displaySeconds(viewTimer(s, t0 + 110_000).segmentRemainingMs), 30);
});

test("timer: finishes exactly at the end and settles", () => {
  const t0 = 0;
  const s = startTimer(createTimer({ rounds: 2, workSec: 10, restSec: 5 }), t0);
  assert.equal(viewTimer(s, 24_999).status, "running");
  assert.equal(viewTimer(s, 25_000).status, "finished");
  assert.equal(viewTimer(s, 1_000_000).elapsedMs, 25_000);
  assert.equal(settleTimer(s, 24_000), s);
  const done = settleTimer(s, 26_000);
  assert.equal(done.status, "finished");
  assert.equal(viewTimer(done, 9_999_999).totalRemainingMs, 0);
  assert.equal(startTimer(done, 30_000), done);
});

test("timer: config clamping and labels", () => {
  assert.deepEqual(sanitizeConfig({ rounds: 0, workSec: -5, restSec: 10 }), { rounds: 1, workSec: 1, restSec: 0 });
  assert.equal(sanitizeConfig({ rounds: 500, workSec: 10, restSec: 10 }).rounds, 99);
  assert.equal(describeConfig(BOXING), "3 rounds × 3 min, 60 s rest");
  assert.equal(describeConfig({ rounds: 1, workSec: 1200, restSec: 0 }), "20 min countdown");
  assert.equal(formatClock(59), "0:59");
  assert.equal(formatClock(3725), "1:02:05");
  assert.equal(displaySeconds(1), 1);
  assert.equal(displaySeconds(0), 0);
  assert.equal(minutesForLog(10_000), 1);
  assert.equal(minutesForLog(5 * 60_000 + 40_000), 6);
});

test("next-time note: optional on old records, carried over from the newest session that has one", () => {
  const old = normalizeSession({ id: "a", date: "2026-12-01", minutes: 20 })!;
  assert.equal("next" in old, false);
  assert.equal(normalizeSession({ ...old, next: " Keep hands up " })!.next, "Keep hands up");
  assert.equal(carryOver([old]), null);
  const ai = { ...session("2026-12-19"), debrief: { reflection: "", keep: "", adjust: "Slow down", generatedAt: "" } };
  assert.deepEqual(carryOver([session("2026-12-20"), ai]), { text: "Slow down", date: "2026-12-19", fromAi: true });
  assert.deepEqual(carryOver([{ ...ai, next: "Own note" }]), { text: "Own note", date: "2026-12-19", fromAi: false });
});
