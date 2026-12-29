// Checks the saved-project store: owner and subject scoping, not-found rules, undo (restore),
// status defaults for older records, corrupt-file safety, and concurrent saves.
// Runs against a temp DATA_DIR set by the test runner, so no real data is read.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import { dataPath } from "@/lib/data-dir";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { SavedProject } from "../types";
import {
  changeSavedProject,
  insertSavedProjects,
  listSavedProjects,
  removeSavedProject,
  restoreSavedProject,
} from "./db";

const DB_FILE = dataPath("learning-projects.json");
const PYTHON: MasterSubjectScope = { activeId: "python", legacyId: "python" };
const MATHS: MasterSubjectScope = { activeId: "maths", legacyId: "python" };
const NO_SUBJECT: MasterSubjectScope = { activeId: null, legacyId: "python" };

let counter = 0;
function project(overrides: Partial<SavedProject> = {}): SavedProject {
  counter += 1;
  const stamp = new Date(Date.UTC(2026, 0, counter)).toISOString();
  return {
    id: `p-${counter}`,
    owner: "alice@example.com",
    masterSubjectId: "python",
    title: `Project ${counter}`,
    description: "A small build.",
    key_concepts: [],
    estimated_hours: 4,
    prerequisites: [],
    deliverables: [],
    stretch_goals: [],
    comments: [],
    status: "not_started",
    completedAt: null,
    createdAt: stamp,
    updatedAt: stamp,
    ...overrides,
  };
}

beforeEach(async () => {
  await fs.rm(DB_FILE, { force: true });
  await fs.rm(`${DB_FILE}.lock`, { force: true });
});

test("empty state: a missing file lists no projects", async () => {
  assert.deepEqual(await listSavedProjects("alice@example.com", PYTHON), []);
});

test("empty state: a blank file lists no projects", async () => {
  await fs.mkdir(dataPath(), { recursive: true });
  await fs.writeFile(DB_FILE, "   \n", "utf8");
  assert.deepEqual(await listSavedProjects("alice@example.com", PYTHON), []);
});

test("happy path: inserted projects are listed newest first", async () => {
  const older = project({ title: "Older", createdAt: "2026-01-01T00:00:00.000Z" });
  const newer = project({ title: "Newer", createdAt: "2026-03-01T00:00:00.000Z" });
  const list = await insertSavedProjects([older, newer], "alice@example.com", PYTHON);
  assert.deepEqual(list.map((p) => p.title), ["Newer", "Older"]);
});

test("owner scope: another user cannot see, change or remove a project", async () => {
  const alice = project({ id: "alice-1" });
  await insertSavedProjects([alice], "alice@example.com", PYTHON);

  assert.deepEqual(await listSavedProjects("bob@example.com", PYTHON), []);
  assert.equal(
    await changeSavedProject("alice-1", "bob@example.com", PYTHON, (p) => ({ ...p, title: "Hacked" })),
    null,
  );
  assert.equal(await removeSavedProject("alice-1", "bob@example.com", PYTHON), null);

  const stillAlices = await listSavedProjects("alice@example.com", PYTHON);
  assert.equal(stillAlices.length, 1);
  assert.equal(stillAlices[0].title, alice.title);
});

test("subject scope: a project saved under one subject is hidden under another", async () => {
  await insertSavedProjects([project({ title: "Python one", masterSubjectId: "python" })], "alice@example.com", PYTHON);
  assert.deepEqual(await listSavedProjects("alice@example.com", MATHS), []);
  assert.equal((await listSavedProjects("alice@example.com", PYTHON)).length, 1);
});

test("subject scope: untagged older records belong to the oldest subject", async () => {
  await insertSavedProjects([project({ title: "Legacy", masterSubjectId: undefined })], "alice@example.com", PYTHON);
  assert.equal((await listSavedProjects("alice@example.com", PYTHON)).length, 1);
  assert.deepEqual(await listSavedProjects("alice@example.com", MATHS), []);
});

test("empty state: with no active subject nothing is listed", async () => {
  await insertSavedProjects([project()], "alice@example.com", PYTHON);
  assert.deepEqual(await listSavedProjects("alice@example.com", NO_SUBJECT), []);
});

test("change: applies the edit but keeps the subject tag fixed", async () => {
  await insertSavedProjects([project({ id: "edit-1" })], "alice@example.com", PYTHON);
  const list = await changeSavedProject("edit-1", "alice@example.com", PYTHON, (p) => ({
    ...p,
    title: "Renamed",
    masterSubjectId: "maths",
  }));
  assert.ok(list);
  assert.equal(list[0].title, "Renamed");
  assert.equal(list[0].masterSubjectId, "python");
});

test("change: an unknown id returns null and writes nothing", async () => {
  await insertSavedProjects([project({ id: "only" })], "alice@example.com", PYTHON);
  assert.equal(await changeSavedProject("missing", "alice@example.com", PYTHON, (p) => p), null);
  assert.equal((await listSavedProjects("alice@example.com", PYTHON)).length, 1);
});

test("remove: returns the remaining list; an unknown id returns null", async () => {
  await insertSavedProjects([project({ id: "a" }), project({ id: "b" })], "alice@example.com", PYTHON);
  const remaining = await removeSavedProject("a", "alice@example.com", PYTHON);
  assert.deepEqual(remaining?.map((p) => p.id), ["b"]);
  assert.equal(await removeSavedProject("a", "alice@example.com", PYTHON), null);
});

test("restore (undo): puts a removed project back for its owner and subject", async () => {
  const gone = project({ id: "undo-1", title: "Back again" });
  await insertSavedProjects([gone], "alice@example.com", PYTHON);
  await removeSavedProject("undo-1", "alice@example.com", PYTHON);
  const list = await restoreSavedProject(gone, "alice@example.com", PYTHON);
  assert.deepEqual(list?.map((p) => p.title), ["Back again"]);
});

test("restore: a project id that already exists is refused", async () => {
  const kept = project({ id: "dup" });
  await insertSavedProjects([kept], "alice@example.com", PYTHON);
  assert.equal(await restoreSavedProject(kept, "alice@example.com", PYTHON), null);
  assert.equal((await listSavedProjects("alice@example.com", PYTHON)).length, 1);
});

test("restore: the owner and subject come from the caller, not the sent record", async () => {
  const forged = project({ id: "forged", owner: "mallory@example.com", masterSubjectId: "maths" });
  const list = await restoreSavedProject(forged, "alice@example.com", PYTHON);
  assert.ok(list);
  assert.equal(list[0].owner, "alice@example.com");
  assert.equal(list[0].masterSubjectId, "python");
  assert.equal((await listSavedProjects("mallory@example.com", MATHS)).length, 0);
});

test("restore: an invalid record throws and is not stored", async () => {
  const bad = { ...project({ id: "bad" }), title: "" } as SavedProject;
  await assert.rejects(restoreSavedProject(bad, "alice@example.com", PYTHON));
  assert.deepEqual(await listSavedProjects("alice@example.com", PYTHON), []);
});

test("older records without status are read as not started", async () => {
  await fs.mkdir(dataPath(), { recursive: true });
  const legacy = { ...project({ id: "old" }) } as Record<string, unknown>;
  delete legacy.status;
  delete legacy.completedAt;
  await fs.writeFile(DB_FILE, JSON.stringify({ projects: [legacy] }), "utf8");
  const [item] = await listSavedProjects("alice@example.com", PYTHON);
  assert.equal(item.status, "not_started");
  assert.equal(item.completedAt, null);
});

test("error path: a corrupt file throws and is not overwritten by a later save", async () => {
  await fs.mkdir(dataPath(), { recursive: true });
  await fs.writeFile(DB_FILE, "{not json", "utf8");
  await assert.rejects(listSavedProjects("alice@example.com", PYTHON), /could not be read/);
  await assert.rejects(insertSavedProjects([project()], "alice@example.com", PYTHON), /could not be read/);
  assert.equal(await fs.readFile(DB_FILE, "utf8"), "{not json");
});

test("error path: a file with an unexpected shape throws and is left alone", async () => {
  await fs.mkdir(dataPath(), { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify({ items: [] }), "utf8");
  await assert.rejects(listSavedProjects("alice@example.com", PYTHON), /unexpected format/);
  await assert.rejects(removeSavedProject("x", "alice@example.com", PYTHON), /unexpected format/);
});

test("concurrency: parallel saves from one process are all kept", async () => {
  const batch = Array.from({ length: 10 }, (_, i) => project({ id: `c-${i}`, title: `Parallel ${i}` }));
  await Promise.all(batch.map((item) => insertSavedProjects([item], "alice@example.com", PYTHON)));
  const list = await listSavedProjects("alice@example.com", PYTHON);
  assert.equal(list.length, 10);
  assert.deepEqual(new Set(list.map((p) => p.id)), new Set(batch.map((p) => p.id)));
});
