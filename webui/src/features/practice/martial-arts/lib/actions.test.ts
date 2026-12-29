/**
 * Tests the Boxing Coach server actions end to end on a throwaway data folder: the empty state,
 * session making and its pain and red-flag rules, completing a session (input checks, the practice
 * log entry, no double entry on a retry), passing techniques, and owner and subject scoping.
 * The signed-in user and the master subject are stubbed, and the AI is switched off so the fixed
 * plan is used. Dates come from the clock at run time, so nothing depends on a fixed day.
 * Run from webui/ with:  node /tmp/opencode/run-test.cjs src/features/practice/martial-arts/lib/actions.test.ts
 */
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import path from "node:path";
import type * as Actions from "../actions";
import type * as PracticeStore from "../../practice-log/lib/store";
import type * as DatesModule from "../../practice-log/lib/dates";
import type { MartialArtsData, MartialArtsResult } from "../types";

const SRC = path.join(process.cwd(), "src");
const SUBJECT_A = "subject-a";
const SUBJECT_B = "subject-b";
const BOXING_NAME = "Boxing basics";
const PIANO_NAME = "Piano";

/** Who is signed in, which subject is active, and what it is called. Changed per test. */
const who = { username: "alice", activeId: SUBJECT_A as string | null, name: BOXING_NAME };

let actions: typeof Actions;
let practice: typeof PracticeStore;
let dates: typeof DatesModule;

/** Replaces a module that is loaded through the `@/` alias, before the action file is imported. */
function stubModule(relativePath: string, exportsObject: Record<string, unknown>) {
  const filename = path.join(SRC, relativePath);
  require.cache[filename] = { id: filename, filename, loaded: true, exports: exportsObject } as unknown as NodeModule;
}

const today = () => dates.localDay(new Date());

/** Loads the page data for the signed-in user. */
async function load(): Promise<MartialArtsData> {
  const result = await actions.loadMartialArtsAction(today());
  assert.equal(result.ok, true, result.ok ? "" : result.error);
  return result.data;
}

function expectOk(result: MartialArtsResult): MartialArtsData {
  assert.equal(result.ok, true, result.ok ? "" : result.error);
  return result.data;
}

function expectError(result: MartialArtsResult): string {
  assert.equal(result.ok, false, "expected the action to be refused");
  if (result.ok) throw new Error("expected an error");
  return result.error;
}

before(async () => {
  stubModule("features/identity/lib/auth-guard.ts", {
    validateIdentity: async () => ({ username: who.username, email: "alice@example.com", groups: [], mustChangePassword: false }),
  });
  stubModule("features/master-subject/lib/context.ts", {
    getMasterSubjectScope: async () => ({
      activeId: who.activeId,
      legacyId: SUBJECT_A,
      subject: who.activeId ? { id: who.activeId, name: who.name, description: "", kind: "skill", profile: {} } : null,
    }),
  });
  // The AI is unavailable in tests, so the planner falls back to the fixed plan.
  stubModule("features/ai/lib/llm.ts", {
    getLlmForCurrentUser: async () => {
      throw new Error("AI is off in tests");
    },
  });
  const dataDir = mkdtempSync(path.join("/tmp/opencode", "martial-actions-"));
  process.env.DATA_DIR = dataDir;
  actions = await import("../actions");
  practice = await import("../../practice-log/lib/store");
  dates = await import("../../practice-log/lib/dates");
});

test("empty state: a new learner sees the day-one basics, no plan and no progress", async () => {
  who.username = "empty-learner";
  who.activeId = SUBJECT_A;
  const data = await load();
  assert.equal(data.plan, null);
  assert.equal(data.subject?.name, BOXING_NAME);
  assert.equal(data.today, today());
  const open = data.techniques.filter((t) => t.status !== "locked").map((t) => t.id);
  assert.deepEqual(open, ["stance", "guard", "step-forward-back"]);
  assert.ok(data.techniques.every((t) => t.progress.timesDrilled === 0 && !t.progress.passedAt));
});

test("no master subject: the coach still works on its own and shows no subject", async () => {
  who.username = "no-subject-learner";
  who.activeId = null;
  const data = await load();
  assert.equal(data.subject, null);
  assert.ok(data.techniques.some((t) => t.status === "ready"));
  const made = expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20 }, today()));
  assert.ok(made.plan, "a plan is saved without a subject");
  who.activeId = SUBJECT_A;
});

test("making a session: a pain-free plan for today, in the fixed plan's day-one techniques", async () => {
  who.username = "maker";
  who.activeId = SUBJECT_A;
  const data = expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20 }, today()));
  assert.ok(data.plan);
  assert.equal(data.plan.date, today());
  assert.equal(data.plan.source, "basic");
  assert.equal(data.plan.pain, "none");
  assert.equal(data.plan.minutes, 20);
  assert.equal(data.plan.completedAt, undefined);
  assert.deepEqual(data.plan.blocks.map((b) => b.techniqueId), ["stance", "guard", "step-forward-back"]);
});

test("invalid input to make a session is refused with a clear message (error path)", async () => {
  who.username = "bad-input";
  who.activeId = SUBJECT_A;
  const cases: [string, unknown][] = [
    ["missing pain answer", { minutes: 20 }],
    ["unknown pain level", { pain: "bad", minutes: 20 }],
    ["minutes not offered", { pain: "none", minutes: 25 }],
    ["minutes missing", { pain: "none" }],
  ];
  for (const [label, input] of cases) {
    const error = expectError(await actions.makeSessionAction(input as never, today()));
    assert.ok(error.length > 0, label);
  }
  const none = await load();
  assert.equal(none.plan, null, "a refused request saves no plan");
});

test("red flags stop the session at once, from the checkbox or from the words typed", async () => {
  who.username = "red-flags";
  who.activeId = SUBJECT_A;
  const checkbox = expectError(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20, redFlag: true }, today()));
  assert.match(checkbox, /Stop: no training today/);
  const typed = expectError(await actions.makeSessionAction({ pain: "mild", painWhere: "chest tightness", minutes: 20 }, today()));
  assert.match(typed, /Stop: no training today/);
  assert.equal((await load()).plan, null);
});

test("sharp pain gives no session and withdraws an unfinished plan, but keeps a finished one", async () => {
  who.username = "sharp";
  who.activeId = SUBJECT_A;
  expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20 }, today()));
  const sharp = expectError(await actions.makeSessionAction({ pain: "sharp", painWhere: "knee", minutes: 20 }, today()));
  assert.match(sharp, /No training today/);
  assert.equal((await load()).plan, null, "the unfinished plan is withdrawn");

  const made = expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20 }, today()));
  const planId = made.plan!.id;
  expectOk(await actions.completeSessionAction({ planId, effort: 6, feel: 3, note: "" }, today()));
  expectError(await actions.makeSessionAction({ pain: "sharp", painWhere: "knee", minutes: 20 }, today()));
  const kept = (await load()).plan;
  assert.ok(kept && kept.id === planId && kept.completedAt, "a finished plan is not withdrawn");
});

test("reporting mild pain replaces an unfinished pain-free plan with a lighter one", async () => {
  who.username = "mild";
  who.activeId = SUBJECT_A;
  expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 30 }, today()));
  const data = expectOk(await actions.makeSessionAction({ pain: "mild", painWhere: "left wrist", minutes: 30 }, today()));
  assert.ok(data.plan);
  assert.equal(data.plan.pain, "mild");
  assert.equal(data.plan.painWhere, "left wrist");
  assert.ok(data.plan.blocks.every((b) => b.rounds <= 2), "mild pain gives at most two rounds");
});

test("completing a session: bad input is refused and nothing is logged", async () => {
  who.username = "complete-bad";
  who.activeId = SUBJECT_A;
  const made = expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20 }, today()));
  const planId = made.plan!.id;
  const cases: [string, unknown][] = [
    ["effort 0", { effort: 0, feel: 3 }],
    ["effort 11", { effort: 11, feel: 3 }],
    ["effort fractional", { effort: 2.5, feel: 3 }],
    ["feel 0", { effort: 5, feel: 0 }],
    ["feel 6", { effort: 5, feel: 6 }],
  ];
  for (const [label, extra] of cases) {
    const error = expectError(await actions.completeSessionAction({ planId, note: "", ...(extra as object) } as never, today()));
    assert.ok(error.length > 0, label);
  }
  assert.equal((await load()).plan?.completedAt, undefined, "the plan stays open");
  const sessions = await practice.readSessions("complete-bad", { activeId: SUBJECT_A, legacyId: SUBJECT_A });
  assert.equal(sessions.length, 0);
});

test("completing a session with a wrong or missing plan id is refused", async () => {
  who.username = "complete-wrong-id";
  who.activeId = SUBJECT_A;
  expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20 }, today()));
  const wrong = expectError(await actions.completeSessionAction({ planId: "not-the-plan", effort: 5, feel: 3, note: "" }, today()));
  assert.match(wrong, /no longer exists/);
  const missing = expectError(await actions.completeSessionAction({ planId: "", effort: 5, feel: 3, note: "" }, today()));
  assert.match(missing, /no longer exists/);
});

test("completing a session logs it once, counts the drills and trims the note", async () => {
  who.username = "complete-ok";
  who.activeId = SUBJECT_A;
  const made = expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20 }, today()));
  const planId = made.plan!.id;
  const long = "  Felt steady.  " + "x".repeat(600);
  const done = expectOk(await actions.completeSessionAction({ planId, effort: 7, feel: 4, note: long }, today()));
  assert.ok(done.plan?.completedAt);
  const stance = done.techniques.find((t) => t.id === "stance")!;
  assert.equal(stance.progress.timesDrilled, 1);
  assert.equal(stance.progress.lastDrilledOn, today());
  assert.equal(stance.status, "drilling");

  const scope = { activeId: SUBJECT_A, legacyId: SUBJECT_A };
  const sessions = await practice.readSessions("complete-ok", scope);
  assert.equal(sessions.length, 1);
  const [session] = sessions;
  assert.equal(session!.id, `martial-${planId}`);
  assert.equal(session!.subject, BOXING_NAME);
  assert.equal(session!.date, today());
  assert.equal(session!.effort, 7);
  assert.equal(session!.feel, 4);
  assert.ok(session!.notes.startsWith("Felt steady."));
  assert.ok(session!.notes.length <= 500, "notes are capped");

  // A retry or a double tap does not add a second entry or count a second drill.
  const again = expectOk(await actions.completeSessionAction({ planId, effort: 7, feel: 4, note: "" }, today()));
  assert.equal(again.techniques.find((t) => t.id === "stance")!.progress.timesDrilled, 1);
  assert.equal((await practice.readSessions("complete-ok", scope)).length, 1);
});

test("a session for a subject that is not boxing keeps coach progress apart and does not log", async () => {
  who.username = "piano-learner";
  who.activeId = SUBJECT_B;
  who.name = PIANO_NAME;
  const made = expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20 }, today()));
  expectOk(await actions.completeSessionAction({ planId: made.plan!.id, effort: 5, feel: 3, note: "" }, today()));
  const logged = await practice.readSessions("piano-learner", { activeId: SUBJECT_B, legacyId: SUBJECT_A });
  assert.equal(logged.length, 0, "no practice-log entry under a non-boxing subject");
  who.name = BOXING_NAME;
  who.activeId = SUBJECT_A;
});

test("passing a technique: locked ones are refused, unpassed-by-drill ones are refused, drilled ones pass", async () => {
  who.username = "passing";
  who.activeId = SUBJECT_A;
  const start = await load();
  const locked = start.techniques.find((t) => t.status === "locked")!;
  const lockedError = expectError(await actions.setPassedAction(locked.id, true, today()));
  assert.match(lockedError, /still locked/);

  const ready = start.techniques.find((t) => t.id === "stance")!;
  const notDrilled = expectError(await actions.setPassedAction(ready.id, true, today()));
  assert.match(notDrilled, /Drill it in at least one finished session/);

  const made = expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20 }, today()));
  expectOk(await actions.completeSessionAction({ planId: made.plan!.id, effort: 6, feel: 3, note: "" }, today()));
  const passed = expectOk(await actions.setPassedAction("stance", true, today()));
  assert.equal(passed.techniques.find((t) => t.id === "stance")!.status, "passed");
  const undone = expectOk(await actions.setPassedAction("stance", false, today()));
  assert.equal(undone.techniques.find((t) => t.id === "stance")!.status, "drilling");
});

test("bad input to pass a technique is refused (error path)", async () => {
  who.username = "pass-bad";
  who.activeId = SUBJECT_A;
  const notChosen = expectError(await actions.setPassedAction(undefined as never, true, today()));
  assert.match(notChosen, /No technique was chosen/);
  const notBool = expectError(await actions.setPassedAction("stance", "yes" as never, today()));
  assert.match(notBool, /No technique was chosen/);
  const unknown = expectError(await actions.setPassedAction("no-such-technique", true, today()));
  assert.ok(unknown.length > 0);
});

test("owner scoping: another learner never sees this learner's plan or progress", async () => {
  who.username = "owner-a";
  who.activeId = SUBJECT_A;
  const made = expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20 }, today()));
  expectOk(await actions.completeSessionAction({ planId: made.plan!.id, effort: 6, feel: 3, note: "private note" }, today()));

  who.username = "owner-b";
  const other = await load();
  assert.equal(other.plan, null);
  assert.ok(other.techniques.every((t) => t.progress.timesDrilled === 0));
  const otherLog = await practice.readSessions("owner-b", { activeId: SUBJECT_A, legacyId: SUBJECT_A });
  assert.equal(otherLog.length, 0);

  who.username = "owner-a";
  assert.ok((await load()).techniques.some((t) => t.progress.timesDrilled > 0));
});

test("subject scoping: progress saved under one subject does not show under another", async () => {
  who.username = "two-subjects";
  who.activeId = SUBJECT_A;
  const made = expectOk(await actions.makeSessionAction({ pain: "none", painWhere: "", minutes: 20 }, today()));
  expectOk(await actions.completeSessionAction({ planId: made.plan!.id, effort: 6, feel: 3, note: "" }, today()));
  assert.ok((await load()).techniques.some((t) => t.progress.timesDrilled > 0));

  who.activeId = SUBJECT_B;
  who.name = PIANO_NAME;
  const elsewhere = await load();
  assert.equal(elsewhere.plan, null);
  assert.ok(elsewhere.techniques.every((t) => t.progress.timesDrilled === 0), "subject A's drills do not show under subject B");
  who.name = BOXING_NAME;
  who.activeId = SUBJECT_A;
});
