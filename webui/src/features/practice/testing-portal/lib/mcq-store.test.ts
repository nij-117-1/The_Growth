/**
 * Checks MCQ set storage in a temporary folder. Run from webui/ with the two aliases the server-only
 * modules need:
 * touch /tmp/opencode/server-only.js && node -e "require('jiti')(process.cwd(),{alias:{'server-only':'/tmp/opencode/server-only.js','@':process.cwd()+'/src'}})('./src/features/practice/testing-portal/lib/mcq-store.test.ts')"
 */
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { UserFacingError } from "@/lib/action-result";
import { createSkill, updateSkill } from "@/features/user-data/lib/skill-store";
import type { McqSetRecord } from "./mcq-rules";
import { SETS_KEEP, addSet, changeSet, placeFor, readSets, readSettings, saveSettings, topicForSet } from "./mcq-store";

const root = mkdtempSync(path.join(os.tmpdir(), "mcq-store-"));
process.env.USER_DATA_DIR = root;
after(() => rmSync(root, { recursive: true, force: true }));

const USER = "tester";
const record = (id: string): McqSetRecord => ({
  id,
  createdAt: "2027-01-05T10:00:00.000Z",
  topic: "Python",
  difficulty: "intermediate",
  mode: "practice",
  contextSetting: "",
  deadline: null,
  questions: [{ question_text: "Q1", options: { A: "a", B: "b", C: "c", D: "d" }, correct_answer: "A", explanation: "" }],
  answers: {},
  status: "open",
  outcome: null,
});

test("General sets live in their own place, away from any skill", async () => {
  const place = await placeFor(USER, { skillId: null, subskillId: null });
  assert.deepEqual(place, { area: "general" });
  await addSet(USER, place, record("general-1"));
  assert.deepEqual((await readSets(USER, place)).map((item) => item.id), ["general-1"]);
});

test("an answer is saved with one locked change, and a missing set is refused", async () => {
  const place = { area: "general" as const };
  const { record: changed, reply } = await changeSet(USER, place, "general-1", (current) => {
    current.answers["0"] = { selected: "A", retries: 0 };
    return "saved";
  });
  assert.equal(reply, "saved");
  assert.equal(changed.answers["0"].selected, "A");
  assert.equal((await readSets(USER, place))[0].answers["0"].selected, "A");
  await assert.rejects(changeSet(USER, place, "nope", () => true), UserFacingError);
});

test("a skill that is not the person's is refused for sets", async () => {
  await assert.rejects(placeFor(USER, { skillId: "does-not-exist", subskillId: null }), UserFacingError);
});

test("a skill and subskill place, and an archived subskill is refused", async () => {
  const skill = await createSkill(USER, { name: "Python", kind: "knowledge" });
  const place = await placeFor(USER, { skillId: skill.id, subskillId: null });
  assert.deepEqual(place, { area: "skill", skillId: skill.id, subskillId: null });
  await addSet(USER, place, record("skill-1"));
  assert.equal((await readSets(USER, place)).length, 1);
});

test("settings are kept per place", async () => {
  const general = { area: "general" as const };
  assert.equal(await readSettings(USER, general), null);
  const settings = { question_type: "practical", num_questions: 4, difficulty_level: "expert", context_setting: "Interview", custom_instructions: "" };
  await saveSettings(USER, general, settings);
  assert.deepEqual(await readSettings(USER, general), settings);
});

test("only the newest sets are kept", async () => {
  const place = { area: "general" as const };
  for (let index = 0; index < SETS_KEEP + 5; index += 1) await addSet(USER, place, record(`bulk-${index}`));
  const kept = await readSets(USER, place);
  assert.equal(kept.length, SETS_KEEP);
  assert.equal(kept[kept.length - 1].id, `bulk-${SETS_KEEP + 4}`);
});

test("the topic is the subskill in a subskill session, and a skill's name is never the topic", async () => {
  const skill = await createSkill(USER, { name: "Python", kind: "knowledge" });
  await updateSkill(USER, skill.id, (current) => ({
    ...current,
    subskills: [{ id: "dec", name: "Decorators", archived: false, mergedInto: null }],
  }));
  const sub = { skillId: skill.id, subskillId: "dec" };
  const whole = { skillId: skill.id, subskillId: null };
  // A draft that still says "Python" is replaced by the subskill.
  assert.equal(await topicForSet(USER, sub, "Python"), "Decorators");
  // A whole-skill session or General cannot send the skill's name as the topic.
  await assert.rejects(topicForSet(USER, whole, "python "), UserFacingError);
  await assert.rejects(topicForSet(USER, { skillId: null, subskillId: null }, "Python"), UserFacingError);
  // Any other topic is kept as typed.
  assert.equal(await topicForSet(USER, whole, "Generators and iterators"), "Generators and iterators");
  assert.equal(await topicForSet(USER, { skillId: null, subskillId: null }, "Sorting"), "Sorting");
});

