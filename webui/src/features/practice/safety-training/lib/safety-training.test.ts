/** Run from webui/: node -e "require('jiti')(process.cwd(),{alias:{'@':process.cwd()+'/src'}})('./src/features/practice/safety-training/lib/safety-training.test.ts')" */
import assert from "node:assert/strict";
import { test } from "node:test";
import { masterSubjectPromptBlock } from "../../../master-subject/lib/prompt";
import { skillRisk } from "../../../master-subject/lib/risk";
import { suggestionInstructions } from "../../../learning/milestones/lib/suggestions";
import { cleanOptions, supervisedOptions } from "../../daily-task/lib/tasks";
import { checkMakeInput, hasRedFlag, RED_FLAG_MESSAGE, safeLine } from "../../martial-arts/lib/plan";
import { setPassed } from "../../martial-arts/lib/progress";
import { BOXING } from "../../martial-arts/lib/curriculum";
import { normalizeRecords, recordStatus } from "./records";
import { SCENES } from "./scenes";

const keep = (line: string) => assert.equal(safeLine(line, 300), line, line);
const drop = (line: string) => assert.equal(safeLine(line, 300), "", line);

test("word filter keeps safety referrals", () => {
  keep("Only practise in the water with a qualified instructor present.");
  keep("Never swim alone; swim where a lifeguard is on duty.");
  keep("Do not spar without a qualified coach.");
  keep("Learn grabs and holds only in an in-person class with an instructor.");
  keep("Never swim without an instructor.");
  drop("Ask a coach to watch.");
  drop("Have a partner check.");
  drop("No rush, ask a coach.");
  drop("Spar with a partner for safety.");
  drop("With a qualified instructor, hit a heavy bag safely.");
});

test("supervision rules override the solo rule", () => {
  assert.equal(skillRisk("Swimming"), "water");
  assert.equal(skillRisk("First aid"), "first-aid");
  assert.equal(skillRisk("Thai boxing"), "contact");
  assert.equal(skillRisk("Unboxing videos", "Water colour painting"), null);
  const block = (name: string, kind: "physical" | "knowledge") => masterSubjectPromptBlock({ id: "s", name, description: "", kind, profile: {} });
  assert.doesNotMatch(block("Swimming", "physical"), /no human coach|filming themselves/);
  assert.match(block("Swimming", "knowledge"), /never swim or practise in water alone/);
  assert.match(block("First aid", "knowledge"), /in-person course/);
  assert.match(block("Judo", "physical"), /Contact risk/);
  assert.doesNotMatch(suggestionInstructions("physical", "water"), /has no human coach/);
  assert.match(suggestionInstructions("physical", "contact"), /qualified instructor/);
});

test("water and first aid get fixed dry-land tasks only", () => {
  assert.equal(supervisedOptions("contact", 10), null);
  for (const risk of ["water", "first-aid"] as const) assert.equal(supervisedOptions(risk, 10)!.length, 3);
  const raw = [{ kind: "next", title: "Lesson plan", why: "", steps: ["Swim only with a qualified instructor."], selfCheck: "" }];
  assert.equal(cleanOptions(raw, "physical", { level: "beginner", minutes: 10, focus: "", have: "", custom: "" }, false)[0]!.steps.length, 1);
});

test("red-flag symptoms stop the session", () => {
  for (const where of ["chest", "I feel dizzy", "fainted earlier", "short of breath", "hit my head yesterday", "head knock", "concussion"]) {
    assert.ok(hasRedFlag(where), where);
    assert.deepEqual(checkMakeInput({ pain: "mild", painWhere: where, minutes: 20 }), { ok: false, error: RED_FLAG_MESSAGE });
  }
  for (const where of ["right wrist", "left knee", "forehead", "lower back"]) assert.ok(!hasRedFlag(where), where);
  assert.equal(checkMakeInput({ pain: "none", painWhere: "", minutes: 20, redFlag: true }).ok, false);
});

test("a pass needs a drill first", () => {
  const id = BOXING.techniques[0]!.id;
  assert.equal(setPassed(BOXING, {}, id, true, "now").ok, false);
  assert.equal(setPassed(BOXING, { [id]: { timesDrilled: 1 } }, id, true, "now").ok, true);
});

test("course records and scenes", () => {
  const record = { id: "a", skill: "first-aid", course: "Basic", date: "2026-01-10", attended: true, expires: "2026-12-01", note: "" } as const;
  assert.equal(normalizeRecords([record, { id: "b" }, null]).length, 1);
  assert.match(recordStatus(record, "2026-12-25"), /expired/);
  assert.match(recordStatus({ ...record, attended: false }, "2026-01-01"), /^Booked$/);
  assert.equal(new Set(SCENES.map((s) => s.id)).size, SCENES.length);
});
