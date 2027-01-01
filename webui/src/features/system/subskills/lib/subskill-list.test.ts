// Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/system/subskills/lib/subskill-list.test.ts')"
import test from "node:test";
import assert from "node:assert/strict";
import type { Attempt, Stage } from "./stage";
import {
  addSubSkill,
  HISTORY_MAX,
  MAX_ACTIVE,
  MAX_FOCUS,
  mergeSubSkills,
  moveSubSkill,
  normalizeSubSkills,
  recordAttempt,
  removeSubSkill,
  renameSubSkill,
  setArchived,
  setFocus,
  setStageByHand,
  type SubSkill,
} from "./subskill-list";

const NOW = "2026-12-01T10:00:00.000Z";

function build(names: string[], stage: Stage = "normal"): SubSkill[] {
  let list: SubSkill[] = [];
  names.forEach((name, i) => {
    const r = addSubSkill(list, { id: `id-${i}`, name, stage, now: NOW });
    if (!r.ok) throw new Error(r.error);
    list = r.list;
  });
  return list;
}

const att = (stage: Stage, percent: number, extra: Partial<Attempt> = {}): Attempt => ({
  at: NOW,
  day: "2026-12-01",
  stage,
  percent,
  mode: "practice",
  helped: false,
  ...extra,
});

function expectOk<T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> {
  assert.equal(r.ok, true, JSON.stringify(r));
  return r as Extract<T, { ok: true }>;
}

test("add: new subskill starts at the given stage, with an empty history", () => {
  const list = expectOk(addSubSkill([], { id: "a", name: "  Decorators  ", stage: "easy", now: NOW })).list;
  assert.deepEqual(list[0], {
    id: "a",
    name: "Decorators",
    stage: "easy",
    bestStage: "easy",
    stageSetByYou: false,
    archived: false,
    focus: false,
    history: [],
    createdAt: NOW,
  });
});

test("add: names must be unique without regard to case, and not empty", () => {
  const list = build(["Functions"]);
  assert.equal(addSubSkill(list, { id: "b", name: "functions", stage: "normal", now: NOW }).ok, false);
  assert.equal(addSubSkill(list, { id: "c", name: "   ", stage: "normal", now: NOW }).ok, false);
  assert.equal(addSubSkill(list, { id: "d", name: "x".repeat(61), stage: "normal", now: NOW }).ok, false);
});

test("add: at most 20 active subskills, archived ones do not count", () => {
  let list = build(Array.from({ length: MAX_ACTIVE }, (_, i) => `S${i}`));
  assert.equal(addSubSkill(list, { id: "x", name: "Extra", stage: "normal", now: NOW }).ok, false);
  list = expectOk(setArchived(list, "id-0", true)).list;
  assert.equal(addSubSkill(list, { id: "x", name: "Extra", stage: "normal", now: NOW }).ok, true);
});

test("rename keeps the id, history and stage", () => {
  let list = build(["Decorators"]);
  list = expectOk(recordAttempt(list, "id-0", att("normal", 90))).list;
  const before = list[0];
  const after = expectOk(renameSubSkill(list, "id-0", "Decorators and closures")).list[0];
  assert.equal(after.id, before.id);
  assert.deepEqual(after.history, before.history);
  assert.equal(after.stage, before.stage);
  assert.equal(after.name, "Decorators and closures");
});

test("two subskills of one skill move independently", () => {
  let list = build(["Functions", "Classes"]);
  list = expectOk(recordAttempt(list, "id-0", att("normal", 90, { mode: "test" }))).list;
  list = expectOk(recordAttempt(list, "id-0", att("normal", 95, { mode: "test" }))).list;
  assert.equal(list[0].stage, "hard");
  assert.equal(list[1].stage, "normal");
  assert.equal(list[1].history.length, 0);
});

test("merge keeps both histories, the higher best stage, and the kept name and stage", () => {
  let list = build(["Loops", "For loops"]);
  list = expectOk(recordAttempt(list, "id-0", att("normal", 90, { mode: "test" }))).list;
  list = expectOk(recordAttempt(list, "id-0", att("normal", 90, { mode: "test" }))).list; // Loops -> hard
  list = expectOk(recordAttempt(list, "id-1", att("normal", 50, { at: "2026-11-01T10:00:00.000Z" }))).list;
  const merged = expectOk(mergeSubSkills(list, "id-1", "id-0")).list;
  assert.equal(merged.length, 1);
  assert.equal(merged[0].name, "Loops");
  assert.equal(merged[0].id, "id-0");
  assert.equal(merged[0].stage, "hard");
  assert.equal(merged[0].bestStage, "hard");
  assert.equal(merged[0].history.length, 3);
  assert.equal(merged[0].history[0].at, "2026-11-01T10:00:00.000Z"); // oldest first
});

test("merge: the higher best stage is kept even when the kept one is lower now", () => {
  let list = build(["A", "B"], "easy");
  list = expectOk(setStageByHand(list, "id-1", "expert")).list;
  const merged = expectOk(mergeSubSkills(list, "id-1", "id-0")).list[0];
  assert.equal(merged.bestStage, "expert");
  assert.equal(merged.stage, "easy");
});

test("remove: only a subskill with no results, otherwise archive", () => {
  let list = build(["Keep", "Drop"]);
  list = expectOk(recordAttempt(list, "id-0", att("normal", 80))).list;
  assert.equal(removeSubSkill(list, "id-0").ok, false);
  assert.equal(expectOk(removeSubSkill(list, "id-1")).list.length, 1);
});

test("archive clears focus, and restore brings the history back", () => {
  let list = build(["A"]);
  list = expectOk(setFocus(list, "id-0", true)).list;
  list = expectOk(recordAttempt(list, "id-0", att("normal", 80))).list;
  list = expectOk(setArchived(list, "id-0", true)).list;
  assert.equal(list[0].focus, false);
  assert.equal(list[0].history.length, 1);
  list = expectOk(setArchived(list, "id-0", false)).list;
  assert.equal(list[0].history.length, 1);
});

test("focus: at most 3 active subskills", () => {
  let list = build(["A", "B", "C", "D"]);
  for (const id of ["id-0", "id-1", "id-2"]) list = expectOk(setFocus(list, id, true)).list;
  assert.equal(setFocus(list, "id-3", true).ok, false);
  assert.equal(list.filter((s) => s.focus).length, MAX_FOCUS);
  list = expectOk(setFocus(list, "id-0", false)).list;
  assert.equal(expectOk(setFocus(list, "id-3", true)).list[3].focus, true);
});

test("set by hand is marked, keeps history, and the next result clears the mark", () => {
  let list = build(["A"]);
  list = expectOk(setStageByHand(list, "id-0", "hard")).list;
  assert.equal(list[0].stageSetByYou, true);
  assert.equal(list[0].bestStage, "hard");
  list = expectOk(recordAttempt(list, "id-0", att("hard", 60))).list;
  assert.equal(list[0].stageSetByYou, false);
  assert.equal(list[0].history.length, 1);
});

test("a stage change by hand that goes down keeps the best stage", () => {
  let list = build(["A"]);
  list = expectOk(setStageByHand(list, "id-0", "expert")).list;
  list = expectOk(setStageByHand(list, "id-0", "easy")).list;
  assert.equal(list[0].stage, "easy");
  assert.equal(list[0].bestStage, "expert");
});

test("move: reorders and rejects bad positions", () => {
  const list = build(["A", "B", "C"]);
  assert.deepEqual(expectOk(moveSubSkill(list, "id-2", 0)).list.map((s) => s.id), ["id-2", "id-0", "id-1"]);
  assert.equal(moveSubSkill(list, "id-0", 5).ok, false);
});

test("history is capped", () => {
  let list = build(["A"]);
  for (let i = 0; i < HISTORY_MAX + 5; i++) list = expectOk(recordAttempt(list, "id-0", att("normal", 50))).list;
  assert.equal(list[0].history.length, HISTORY_MAX);
});

test("a damaged saved list keeps the good items and drops the rest", () => {
  const stored = [
    { id: "ok", name: "Good", stage: "hard", bestStage: "easy", history: [att("hard", 80)] },
    { id: "", name: "No id", stage: "easy", bestStage: "easy" },
    { id: "bad", name: "Bad stage", stage: "legendary", bestStage: "easy" },
    "not an object",
    null,
  ];
  const clean = normalizeSubSkills(stored);
  assert.equal(clean.length, 1);
  assert.equal(clean[0].id, "ok");
  assert.equal(clean[0].bestStage, "hard"); // never below the current stage
  assert.deepEqual(normalizeSubSkills("nope"), []);
});
