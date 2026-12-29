import test from "node:test";
import assert from "node:assert/strict";
import type { CareerPath, ScoreDoc } from "../../types";
import { COACH_LIMITS, CommentTextSchema, GrantSchema, InviteSchema, UsernameSchema, type CoachDoc, type Grant } from "../types";
import { toReport } from "./report";
import {
  NO_ACCESS,
  activeGrant,
  addComment,
  addInvite,
  changeGrant,
  invitationFor,
  isConfirmed,
  isExpired,
  isOpen,
  measuresFor,
  normalizeCoachDoc,
  setConfirmed,
  sharedView,
} from "./rules";

const DAY = 86_400_000;
const HOUR = 3_600_000;
const T0 = "2026-03-01T10:00:00.000Z";
const plus = (iso: string, ms: number) => new Date(Date.parse(iso) + ms).toISOString();

const grant = (over: Partial<Grant> = {}): Grant => ({
  id: "g1",
  coach: "coach_ann",
  pathId: "p1",
  status: "active",
  shareScores: false,
  createdAt: T0,
  comments: [],
  commentTimes: [],
  confirmed: [],
  ...over,
});

const path = (over: Partial<CareerPath> = {}): CareerPath => ({
  id: "p1",
  goal: "Goal",
  field: "Field",
  pack: "sport",
  country: "SECRET-COUNTRY",
  hoursPerWeek: 7,
  stages: [
    {
      id: "s1",
      title: "Stage one",
      summary: "",
      checkpoints: [
        { id: "c1", text: "Point one", done: true },
        { id: "c2", text: "Point two", done: false },
      ],
    },
  ],
  stageId: "s1",
  aiDrafted: false,
  sources: [],
  createdAt: "x",
  updatedAt: "x",
  ...over,
});

const emptyDoc = (): CoachDoc => ({ grants: [], incoming: [], inviteTimes: [] });
const invite = { id: "n1", coach: "coach_ann", pathId: "p1", shareScores: false };

test("a pending invitation expires at exactly 14 days, an accepted one never does", () => {
  const pending = grant({ status: "pending" });
  assert.equal(isExpired(pending, plus(T0, 14 * DAY - 1)), false);
  assert.equal(isExpired(pending, plus(T0, 14 * DAY)), true);
  assert.equal(isExpired(grant({ status: "active" }), plus(T0, 365 * DAY)), false);
  assert.equal(isExpired(grant({ status: "ended" }), plus(T0, 365 * DAY)), false);
});

test("open means waiting or accepted and not expired", () => {
  const cases: [Partial<Grant>, number, boolean][] = [
    [{ status: "pending" }, 0, true],
    [{ status: "pending" }, 14 * DAY, false],
    [{ status: "active" }, 30 * DAY, true],
    [{ status: "ended" }, 0, false],
  ];
  for (const [over, age, expected] of cases) {
    assert.equal(isOpen(grant(over), plus(T0, age)), expected, JSON.stringify(over) + " after " + age + " ms");
  }
});

test("invitations are capped per day, and the window slides", () => {
  let doc = emptyDoc();
  for (let i = 0; i < COACH_LIMITS.invitesPerDay; i++) {
    doc = addInvite(doc, { ...invite, id: `n${i}`, coach: `coach_${i}` }, T0);
  }
  assert.throws(() => addInvite(doc, { ...invite, id: "x", coach: "late" }, plus(T0, DAY - 1)), /today/);
  // Ending one invitation frees an open slot, so only the daily window is left to block.
  const freed = changeGrant(doc, "n0", (g) => ({ ...g, status: "ended" }));
  assert.doesNotThrow(() => addInvite(freed, { ...invite, id: "x", coach: "late" }, plus(T0, DAY)));
});

test("the same coach cannot be invited twice to one path while open, but can after ending", () => {
  const doc: CoachDoc = { ...emptyDoc(), grants: [grant({ status: "pending" })] };
  assert.throws(() => addInvite(doc, invite, T0), /already invited/);
  assert.doesNotThrow(() => addInvite(doc, { ...invite, pathId: "p2" }, T0));
  const ended: CoachDoc = { ...emptyDoc(), grants: [grant({ status: "ended" })] };
  assert.equal(addInvite(ended, invite, T0).grants.length, 2);
});

test("open invitations are capped, and the full list blocks new ones", () => {
  const open: CoachDoc = {
    ...emptyDoc(),
    grants: Array.from({ length: COACH_LIMITS.open }, (_, i) => grant({ id: `o${i}`, coach: `c${i}` })),
  };
  assert.throws(() => addInvite(open, invite, T0), /End one first/);
  const kept: CoachDoc = {
    ...emptyDoc(),
    grants: Array.from({ length: COACH_LIMITS.kept }, (_, i) => grant({ id: `k${i}`, coach: `k${i}`, status: "ended" })),
  };
  assert.throws(() => addInvite(kept, invite, T0), /list is full/);
});

test("invitationFor only returns an open invitation addressed to that coach", () => {
  const doc: CoachDoc = { ...emptyDoc(), grants: [grant({ status: "pending" })] };
  assert.ok(invitationFor(doc, "coach_ann", "g1", T0));
  assert.equal(invitationFor(doc, "someone_else", "g1", T0), null);
  assert.equal(invitationFor(doc, "coach_ann", "missing", T0), null);
  assert.equal(invitationFor(doc, "coach_ann", "g1", plus(T0, 14 * DAY)), null);
  const ended: CoachDoc = { ...emptyDoc(), grants: [grant({ status: "ended" })] };
  assert.equal(invitationFor(ended, "coach_ann", "g1", T0), null);
});

test("activeGrant needs an accepted grant for the same coach and path", () => {
  const doc: CoachDoc = {
    ...emptyDoc(),
    grants: [grant({ id: "a", status: "pending" }), grant({ id: "b", pathId: "p2" }), grant({ id: "c", status: "ended" })],
  };
  assert.equal(activeGrant(doc, "coach_ann", "p1"), null);
  assert.equal(activeGrant(doc, "coach_ann", "p2")?.id, "b");
  assert.equal(activeGrant(doc, "other", "p2"), null);
});

test("changeGrant touches only the named grant", () => {
  const doc: CoachDoc = { ...emptyDoc(), grants: [grant({ id: "a" }), grant({ id: "b" })] };
  const next = changeGrant(doc, "b", (g) => ({ ...g, shareScores: true }));
  assert.equal(next.grants[0].shareScores, false);
  assert.equal(next.grants[1].shareScores, true);
  assert.equal(doc.grants[1].shareScores, false, "input is not mutated");
});

test("comments are limited to 20 an hour, and the hour window is exact", () => {
  let g = grant();
  for (let i = 0; i < COACH_LIMITS.commentsPerHour; i++) {
    g = addComment(g, { id: `m${i}`, text: "ok", at: plus(T0, i) });
  }
  assert.throws(() => addComment(g, { id: "x", text: "ok", at: plus(T0, 100) }), /one hour/);
  assert.doesNotThrow(() => addComment(g, { id: "x", text: "ok", at: plus(T0, HOUR) }));
});

test("comments are capped per invitation", () => {
  const full = grant({ comments: Array.from({ length: COACH_LIMITS.comments }, (_, i) => ({ id: `c${i}`, text: "a", at: T0 })) });
  assert.throws(() => addComment(full, { id: "x", text: "ok", at: T0 }), /already has/);
});

test("confirming an unknown or removed checkpoint is refused", () => {
  const g = grant();
  assert.throws(() => setConfirmed(g, path(), "gone", true, T0), /removed/);
});

test("confirmation can be taken back, and a reworded checkpoint is no longer confirmed", () => {
  const confirmed = setConfirmed(grant(), path(), "c1", true, T0);
  assert.equal(isConfirmed(confirmed, { id: "c1", text: "Point one" }), true);
  const undone = setConfirmed(confirmed, path(), "c1", false, T0);
  assert.equal(undone.confirmed.length, 0);
  assert.equal(isConfirmed(confirmed, { id: "c1", text: "Point one, reworded" }), false);
});

test("normalizeCoachDoc turns anything unreadable into an empty or partial record, never a guess", () => {
  for (const junk of [null, undefined, "text", 42, [], { grants: "nope", incoming: 7, inviteTimes: {} }]) {
    assert.deepEqual(normalizeCoachDoc(junk), emptyDoc(), JSON.stringify(junk));
  }
  const doc = normalizeCoachDoc({
    grants: [grant({ id: "good" }), { id: "bad", coach: "..", pathId: "p1" }],
    incoming: [{ learner: "a_learner", grantId: "good" }, { learner: "../x", grantId: "g" }],
    inviteTimes: [T0, 5, null],
  });
  assert.deepEqual(doc.grants.map((g) => g.id), ["good"]);
  assert.deepEqual(doc.incoming, [{ learner: "a_learner", grantId: "good" }]);
  assert.deepEqual(doc.inviteTimes, [T0]);
});

test("sharedView shows only the chosen fields, and results only when shared", () => {
  const scores: ScoreDoc = {
    metrics: [{ id: "m", pathId: "p1", name: "Run", unit: "s", better: "lower", target: null }],
    scores: [{ id: "r", pathId: "p1", metricId: "m", value: 99, date: "2026-02-01", note: "SECRET-NOTE" }],
  };
  const g = setConfirmed(grant(), path(), "c1", true, T0);
  const hidden = sharedView("a_learner", g, path(), scores);
  assert.equal(hidden.measures, null);
  assert.equal(hidden.stages[0].checkpoints[0].confirmed, true);
  assert.equal(hidden.stages[0].checkpoints[1].confirmed, false);
  assert.doesNotMatch(JSON.stringify(hidden), /SECRET|hoursPerWeek|sources|country|aiDrafted/);

  const shared = sharedView("a_learner", grant({ shareScores: true }), path(), scores);
  assert.equal(shared.measures?.[0].results[0].value, 99);
  assert.doesNotMatch(JSON.stringify(shared), /SECRET-NOTE/);
  assert.equal(sharedView("a_learner", grant({ shareScores: true }), path(), null).measures, null);
});

test("measuresFor keeps one path, the newest ten results, and no notes", () => {
  const scores: ScoreDoc = {
    metrics: [
      { id: "m", pathId: "p1", name: "Run", unit: "s", better: "lower", target: 120 },
      { id: "other", pathId: "p2", name: "Other", unit: "s", better: "higher", target: null },
      { id: "empty", pathId: "p1", name: "Empty", unit: "s", better: "higher", target: null },
    ],
    scores: Array.from({ length: 12 }, (_, i) => ({
      id: `r${i}`,
      pathId: "p1",
      metricId: "m",
      value: i,
      date: `2026-01-${String(i + 1).padStart(2, "0")}`,
      note: "private",
    })).concat([{ id: "x", pathId: "p2", metricId: "other", value: 1, date: "2026-03-01", note: "" }]),
  };
  const [run, empty] = measuresFor("p1", scores);
  assert.equal(run.results.length, 10);
  assert.equal(run.results[0].date, "2026-01-12", "newest first");
  assert.equal(run.results.at(-1)?.date, "2026-01-03");
  assert.equal(run.target, 120);
  assert.deepEqual(empty.results, []);
  assert.deepEqual(Object.keys(run.results[0]).sort(), ["date", "value"]);
  assert.deepEqual(measuresFor("nothing", scores), []);
});

test("the report escapes the goal so it cannot inject markdown", () => {
  const report = toReport(path({ goal: "# Hack *x*" }), [], null, "2026-03-01");
  assert.match(report.split("\n")[0], /^# Progress report: \\# Hack \\\*x\\\*$/);
});

test("the report says when there are no results, and omits results when not given", () => {
  const measures = measuresFor("p1", {
    metrics: [{ id: "m", pathId: "p1", name: "Run", unit: "s", better: "lower", target: null }],
    scores: [],
  });
  const withResults = toReport(path(), [], measures, "2026-03-01");
  assert.match(withResults, /## Results/);
  assert.match(withResults, /### Run/);
  assert.match(withResults, /No results yet\./);
  assert.doesNotMatch(toReport(path(), [], null, "2026-03-01"), /## Results/);
});

test("the report counts ticked checkpoints and marks the current stage", () => {
  const report = toReport(path(), [], null, "2026-03-01");
  assert.match(report, /1 of 2 checkpoints ticked\./);
  assert.match(report, /## Stage one \(working on now\)/);
  assert.match(report, /- \[x\] Point one\n/);
  assert.match(report, /- \[ \] Point two\n/);
});

test("the report only credits confirmations from this path's own grants", () => {
  const confirmedOnOtherPath = grant({ pathId: "p2", confirmed: [{ checkpointId: "c1", text: "Point one", at: T0 }] });
  const report = toReport(path(), [confirmedOnOtherPath], null, "2026-03-01");
  assert.doesNotMatch(report, /coach confirmed/);
});

test("usernames are validated like folder names", () => {
  const cases: [string, boolean][] = [
    ["coach_ann", true],
    ["Ann.Lee-2", true],
    ["  padded  ", true],
    ["", false],
    [".", false],
    ["..", false],
    ["a/b", false],
    ["a b", false],
    ["ünïcode", false],
    ["x".repeat(COACH_LIMITS.username), true],
    ["x".repeat(COACH_LIMITS.username + 1), false],
  ];
  for (const [input, ok] of cases) {
    assert.equal(UsernameSchema.safeParse(input).success, ok, JSON.stringify(input));
  }
});

test("comment text is cleaned of control characters, and empty text is refused", () => {
  assert.equal(CommentTextSchema.parse("  hi\u0007 there\n\tok  "), "hi there\n\tok");
  for (const blank of ["", "   ", "\u0001\u0002"]) {
    assert.equal(CommentTextSchema.safeParse(blank).success, false, JSON.stringify(blank));
  }
  assert.equal(CommentTextSchema.safeParse("x".repeat(COACH_LIMITS.comment)).success, true);
  assert.equal(CommentTextSchema.safeParse("x".repeat(COACH_LIMITS.comment + 1)).success, false);
});

test("invites need a valid username and the acknowledgement, and a path id", () => {
  assert.equal(InviteSchema.safeParse({ ...invite, coach: "coach_ann", acknowledged: true }).success, true);
  assert.equal(InviteSchema.safeParse({ coach: "coach_ann", pathId: "", shareScores: false, acknowledged: true }).success, false);
  assert.equal(InviteSchema.safeParse({ coach: "coach_ann", pathId: "p1", shareScores: "yes", acknowledged: true }).success, false);
});

test("a stored grant must match the schema to be read", () => {
  assert.equal(GrantSchema.safeParse(grant({ status: "archived" as never })).success, false);
  assert.equal(GrantSchema.safeParse(grant()).success, true);
  assert.equal(NO_ACCESS.length > 0, true);
});
