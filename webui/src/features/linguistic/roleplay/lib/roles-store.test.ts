import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRole, deleteRole, listRoles, updateRole } from "./roles-store";

let root: string;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "roleplay-roles-"));
  process.env.USER_DATA_DIR = root;
});

const alice = "alice";
const bob = "bob";

test("a new user has no personas", async () => {
  assert.deepEqual(await listRoles(alice), []);
});

test("createRole saves a persona and listRoles returns it sorted by key", async () => {
  await createRole(alice, { name: "Zed waiter", prompt: "You are Zed." });
  await createRole(alice, { name: "anna", prompt: "You are Anna." });
  assert.deepEqual(await listRoles(alice), [
    { name: "anna", prompt: "You are Anna." },
    { name: "Zed waiter", prompt: "You are Zed." },
  ]);
});

test("a name that differs only by case or spaces is the same persona", async () => {
  await createRole(alice, { name: "Captain Bob", prompt: "First." });
  await assert.rejects(createRole(alice, { name: "captain_bob", prompt: "Second." }), {
    message: "A persona with this name already exists.",
  });
  assert.deepEqual(await listRoles(alice), [{ name: "Captain Bob", prompt: "First." }]);
});

test("updateRole changes only the prompt and rejects a missing persona", async () => {
  await createRole(alice, { name: "Chef", prompt: "Old." });
  assert.deepEqual(await updateRole(alice, "chef", "New."), { name: "Chef", prompt: "New." });
  assert.deepEqual(await listRoles(alice), [{ name: "Chef", prompt: "New." }]);
  await assert.rejects(updateRole(alice, "ghost", "x"), { message: "Role not found" });
});

test("deleteRole removes a persona and rejects a missing one", async () => {
  await createRole(alice, { name: "Chef", prompt: "P." });
  await createRole(alice, { name: "Guard", prompt: "Q." });
  await deleteRole(alice, "CHEF");
  assert.deepEqual(await listRoles(alice), [{ name: "Guard", prompt: "Q." }]);
  await assert.rejects(deleteRole(alice, "chef"), { message: "Role not found" });
});

test("personas are scoped to their owner", async () => {
  await createRole(alice, { name: "Secret", prompt: "Alice only." });
  assert.deepEqual(await listRoles(bob), []);
  await assert.rejects(updateRole(bob, "secret", "hijack"), { message: "Role not found" });
  await assert.rejects(deleteRole(bob, "secret"), { message: "Role not found" });
  assert.deepEqual(await listRoles(alice), [{ name: "Secret", prompt: "Alice only." }]);
});

test("a damaged entry in the stored file is ignored, and valid entries still load", async () => {
  await createRole(alice, { name: "Good", prompt: "Fine." });
  const file = path.join(root, alice, "linguistic.roleplay-roles.json");
  const stored = JSON.parse(await fs.readFile(file, "utf8")) as Record<string, unknown>;
  stored.broken = { name: 42 };
  stored.empty = null;
  await fs.writeFile(file, JSON.stringify(stored), "utf8");
  assert.deepEqual(await listRoles(alice), [{ name: "Good", prompt: "Fine." }]);
});

test("a stored file that is not an object is treated as no personas", async () => {
  const dir = path.join(root, alice);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "linguistic.roleplay-roles.json"), "[1,2]", "utf8");
  assert.deepEqual(await listRoles(alice), []);
});
