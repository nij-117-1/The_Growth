/**
 * Checks session places in a temporary folder. Run from webui/:
 * touch /tmp/opencode/server-only.js && node -e "require('jiti')(process.cwd(),{alias:{'server-only':'/tmp/opencode/server-only.js','@':process.cwd()+'/src'}})('./src/features/sessions/lib/session-place-store.test.ts')"
 */
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createSkill, updateSkill } from "@/features/user-data/lib/skill-store";
import { checkPlace } from "./place-check";
import { SessionError, createSession, duplicateSession, listToolSessions, setSessionPlace } from "./session-repo";

const root = mkdtempSync(path.join(os.tmpdir(), "session-place-"));
process.env.USER_DATA_DIR = root;
after(() => rmSync(root, { recursive: true, force: true }));

const USER = "tester";
const TOOL = "practice.testing-portal.mcq";

test("a new session keeps the place it was made for; without one it is General", async () => {
  const skill = await createSkill(USER, { name: "Python", kind: "knowledge" });
  await updateSkill(USER, skill.id, (current) => ({
    ...current,
    subskills: [{ id: "dec", name: "Decorators", archived: false, mergedInto: null }],
  }));
  const place = await checkPlace(USER, { skillId: skill.id, subskillId: "dec" });
  const tagged = await createSession(USER, TOOL, "", place);
  const plain = await createSession(USER, TOOL, "", null);
  const sessions = await listToolSessions(USER, TOOL);
  assert.deepEqual(sessions.find((item) => item.id === tagged.id)?.place, { skillId: skill.id, subskillId: "dec" });
  assert.equal(sessions.find((item) => item.id === plain.id)?.place, undefined);
});

test("a copy keeps the place, and moving a session changes it without moving it in the list", async () => {
  const sessions = await listToolSessions(USER, TOOL);
  const tagged = sessions.find((item) => item.place);
  assert.ok(tagged);
  const copy = await duplicateSession(USER, TOOL, tagged.id);
  assert.deepEqual(copy.meta.place, tagged.place);

  const moved = await setSessionPlace(USER, TOOL, tagged.id, null);
  assert.equal(moved.place, undefined);
  assert.equal(moved.updatedAt, tagged.updatedAt);
});

test("a place on someone else's skill, an archived subskill, or an unknown skill is refused", async () => {
  await assert.rejects(checkPlace(USER, { skillId: "not-mine", subskillId: null }), SessionError);
  const skill = await createSkill(USER, { name: "Thai", kind: "physical" });
  await assert.rejects(checkPlace(USER, { skillId: skill.id, subskillId: "missing" }), SessionError);
  await updateSkill(USER, skill.id, (current) => ({
    ...current,
    subskills: [{ id: "old", name: "Old", archived: true, mergedInto: null }],
  }));
  await assert.rejects(checkPlace(USER, { skillId: skill.id, subskillId: "old" }), SessionError);
});
