// Checks the v3.2 storage layout in a temporary folder. skill-store.ts imports "server-only", which
// only exists inside Next, so run it from webui/ with that import pointed at an empty file:
// touch /tmp/server-only.js && node -e "require('jiti')(process.cwd(),{alias:{'server-only':'/tmp/server-only.js'}})('./src/features/user-data/lib/skill-store.test.ts')"
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { SkillIndex } from "./skill-index";
import { appFile, skillIndexFile, userRoot } from "./skill-paths";
import { createSkill, listSkills, readAppData, readAppInSkill, readSkill, updateAppData, updateSkill } from "./skill-store";

const root = mkdtempSync(path.join(os.tmpdir(), "skill-store-"));
process.env.USER_DATA_DIR = root;
after(() => rmSync(root, { recursive: true, force: true }));

const sub = (id: string, mergedInto: string | null = null) => ({ id, name: id, archived: false, mergedInto });
const withSubskills = (...items: ReturnType<typeof sub>[]) => (skill: SkillIndex): SkillIndex => ({ ...skill, subskills: items });
const add = (value: string) => (list: string[]) => [...list, value];

async function python(user: string) {
  const skill = await createSkill(user, { name: "Python", kind: "knowledge" });
  await updateSkill(user, skill.id, withSubskills(sub("functions"), sub("decorators")));
  return skill.id;
}

test("files land in the agreed folders", async () => {
  const skillId = await python("layout");
  await updateAppData<string[]>("layout", { area: "skill", skillId, subskillId: "decorators" }, "test", [], add("a"));
  await updateAppData<string[]>("layout", { area: "skill", skillId }, "test", [], add("b"));
  await updateAppData<string[]>("layout", { area: "general" }, "debate", [], add("c"));
  await updateAppData<string[]>("layout", { area: "personal" }, "sleep", [], add("d"));
  for (const file of [
    `skills/${skillId}/index.json`, `skills/${skillId}/subskills/decorators/test.json`, `skills/${skillId}/apps/test.json`,
    "general/debate.json", "personal/sleep.json",
  ]) assert.ok(existsSync(path.join(root, "layout", file)), file);
});

test("each user sees only their own skills", async () => {
  const skillId = await python("alice");
  assert.equal(await readSkill("bob", skillId), null);
  assert.deepEqual(await listSkills("bob"), []);
  await assert.rejects(updateAppData("bob", { area: "skill", skillId }, "test", [], (list) => list), /does not exist/);
  assert.ok(!existsSync(userRoot("bob")));
});

test("names that could leave the folder are refused", () => {
  for (const bad of ["..", "../x", "a/b", "", ".hidden", "a.json"]) {
    assert.throws(() => skillIndexFile("alice", bad));
    assert.throws(() => appFile("alice", { area: "general" }, bad));
    assert.throws(() => appFile("alice", { area: "skill", skillId: "s", subskillId: bad }, "test"));
  }
  assert.throws(() => userRoot(".."));
});

test("an unknown skill or subskill is never created by a write", async () => {
  const skillId = await python("unknown");
  await assert.rejects(updateAppData("unknown", { area: "skill", skillId, subskillId: "nope" }, "test", [], (list) => list), /does not exist/);
  await assert.rejects(updateSkill("unknown", "nope", (skill) => skill), /does not exist/);
  assert.ok(!existsSync(path.join(root, "unknown", "skills", "nope")));
  assert.deepEqual(await readAppData("unknown", { area: "skill", skillId, subskillId: "nope" }, "test", ["none"]), ["none"]);
});

test("merging keeps old work and sends new work to the remaining subskill", async () => {
  const skillId = await python("merge");
  const place = (subskillId: string) => ({ area: "skill" as const, skillId, subskillId });
  await updateAppData<string[]>("merge", place("functions"), "test", [], add("old"));
  await updateSkill("merge", skillId, withSubskills(sub("functions", "decorators"), sub("decorators")));
  await updateAppData<string[]>("merge", place("functions"), "test", [], add("new"));
  assert.deepEqual(await readAppInSkill("merge", skillId, "test"), [
    { subskillId: "decorators", data: ["old"] },
    { subskillId: "decorators", data: ["new"] },
  ]);
});

test("a subskill with work cannot be removed, an empty one can", async () => {
  const skillId = await python("remove");
  await updateAppData<string[]>("remove", { area: "skill", skillId, subskillId: "functions" }, "test", [], add("a"));
  await assert.rejects(updateSkill("remove", skillId, withSubskills(sub("decorators"))), /saved work/);
  assert.equal((await updateSkill("remove", skillId, withSubskills(sub("functions")))).subskills.length, 1);
});

test("bad indexes are refused and the saved one stays", async () => {
  const skillId = await python("rules");
  await assert.rejects(updateSkill("rules", skillId, withSubskills(sub("a"), sub("a"))));
  await assert.rejects(updateSkill("rules", skillId, withSubskills(sub("a", "b"), sub("b", "a"))));
  await assert.rejects(updateSkill("rules", skillId, withSubskills(sub("a", "gone"))));
  await assert.rejects(updateSkill("rules", skillId, (skill) => ({ ...skill, id: "other" })));
  assert.equal((await readSkill("rules", skillId))?.subskills.length, 2);
});

test("fields from a newer version are kept", async () => {
  const skillId = await python("newer");
  await updateSkill("newer", skillId, (skill) => ({ ...skill, mainArea: "knowledge" }));
  assert.equal((await updateSkill("newer", skillId, (skill) => ({ ...skill, name: "Python 3" }))).mainArea, "knowledge");
});

test("a damaged file is reported and not overwritten", async () => {
  const skillId = await python("damaged");
  const file = appFile("damaged", { area: "skill", skillId }, "test");
  await updateAppData<string[]>("damaged", { area: "skill", skillId }, "test", [], add("a"));
  writeFileSync(file, "{ broken");
  await assert.rejects(updateAppData<string[]>("damaged", { area: "skill", skillId }, "test", [], add("b")));
  assert.equal(readFileSync(file, "utf8"), "{ broken");
});

test("saves at the same moment are all kept", async () => {
  const skillId = await python("busy");
  const values = Array.from({ length: 20 }, (_, index) => String(index));
  await Promise.all(values.map((value) => updateAppData<string[]>("busy", { area: "skill", skillId }, "test", [], add(value))));
  assert.equal((await readAppData<string[]>("busy", { area: "skill", skillId }, "test", [])).length, 20);
});
