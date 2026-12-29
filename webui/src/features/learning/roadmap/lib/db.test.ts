// Tests for the roadmap store (db.ts): owner isolation, subject scope, writes, and damaged files.
// DATA_DIR is set by the test runner to a scratch folder, so the real store is never touched.
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { rm, writeFile } from "node:fs/promises";
import { dataPath } from "@/lib/data-dir";
import type { Roadmap } from "../types";
import {
  changeRoadmap,
  deleteRoadmap,
  getRoadmap,
  insertRoadmap,
  listRoadmaps,
  saveRoadmap,
} from "./db";

const FILE = dataPath("roadmaps.json");
const ALICE = "alice";
const BOB = "bob";
const SUBJECT_1 = { activeId: "subject-1", legacyId: "subject-1" };
const SUBJECT_2 = { activeId: "subject-2", legacyId: "subject-1" };

const roadmap = (overrides: Partial<Roadmap> & { id: string }): Roadmap =>
  ({
    owner: ALICE,
    masterSubjectId: "subject-1",
    subject: "Piano",
    start_level: "Beginner",
    target_level: "Advanced",
    mode: "detailed",
    persona_style: "teacher",
    user_instructions: "",
    persona: "A patient teacher.",
    main_topics: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  }) as Roadmap;

const readStored = async (): Promise<Roadmap[]> => {
  const { readFile } = await import("node:fs/promises");
  return (JSON.parse(await readFile(FILE, "utf8")) as { roadmaps: Roadmap[] }).roadmaps;
};

beforeEach(async () => {
  await rm(FILE, { force: true });
});

test("a user gets back the roadmap they saved, and another user gets null for the same id", async () => {
  await insertRoadmap(roadmap({ id: "r1" }));
  assert.equal((await getRoadmap("r1", ALICE, SUBJECT_1))?.id, "r1");
  assert.equal(await getRoadmap("r1", BOB, SUBJECT_1), null);
});

test("a roadmap outside the active subject is not returned by id", async () => {
  await insertRoadmap(roadmap({ id: "r1", masterSubjectId: "subject-1" }));
  assert.equal(await getRoadmap("r1", ALICE, SUBJECT_2), null);
});

test("listRoadmaps returns the owner's roadmaps newest first", async () => {
  await insertRoadmap(roadmap({ id: "old", updatedAt: "2026-01-01T00:00:00.000Z" }));
  await insertRoadmap(roadmap({ id: "new", updatedAt: "2026-03-01T00:00:00.000Z" }));
  await insertRoadmap(roadmap({ id: "bobs", owner: BOB, updatedAt: "2026-04-01T00:00:00.000Z" }));
  const list = await listRoadmaps(ALICE, SUBJECT_1);
  assert.deepEqual(list.map((r) => r.id), ["new", "old"]);
});

test("saveRoadmap updates the owner's copy and returns it", async () => {
  await insertRoadmap(roadmap({ id: "r1", subject: "Piano" }));
  const saved = await saveRoadmap("r1", ALICE, roadmap({ id: "r1", subject: "Piano, advanced" }), SUBJECT_1);
  assert.equal(saved?.subject, "Piano, advanced");
  assert.equal((await readStored())[0].subject, "Piano, advanced");
});

test("saveRoadmap by another user returns null and leaves the owner's record unchanged", async () => {
  await insertRoadmap(roadmap({ id: "r1", subject: "Piano" }));
  const saved = await saveRoadmap("r1", BOB, roadmap({ id: "r1", owner: BOB, subject: "Hacked" }), SUBJECT_1);
  assert.equal(saved, null);
  assert.equal((await readStored())[0].subject, "Piano");
});

test("saveRoadmap keeps the subject tag set at creation, whatever the client sends", async () => {
  await insertRoadmap(roadmap({ id: "r1", masterSubjectId: "subject-1" }));
  await saveRoadmap("r1", ALICE, roadmap({ id: "r1", masterSubjectId: "subject-2" }), SUBJECT_1);
  assert.equal((await readStored())[0].masterSubjectId, "subject-1");
});

test("changeRoadmap that throws writes nothing", async () => {
  await insertRoadmap(roadmap({ id: "r1", subject: "Piano" }));
  await assert.rejects(
    changeRoadmap("r1", ALICE, SUBJECT_1, () => {
      throw new Error("That point no longer exists.");
    }),
    /no longer exists/,
  );
  assert.equal((await readStored())[0].subject, "Piano");
});

test("changeRoadmap by another user returns null and changes nothing", async () => {
  await insertRoadmap(roadmap({ id: "r1" }));
  const result = await changeRoadmap("r1", BOB, SUBJECT_1, (current) => ({ next: { ...current, subject: "X" }, result: 1 }));
  assert.equal(result, null);
  assert.equal((await readStored())[0].subject, "Piano");
});

test("deleteRoadmap removes only the owner's roadmap", async () => {
  await insertRoadmap(roadmap({ id: "r1" }));
  assert.equal(await deleteRoadmap("r1", BOB, SUBJECT_1), false, "another user cannot delete it");
  assert.equal((await readStored()).length, 1);
  assert.equal(await deleteRoadmap("r1", ALICE, SUBJECT_1), true);
  assert.equal((await readStored()).length, 0);
});

test("deleteRoadmap returns false for an id that does not exist", async () => {
  await insertRoadmap(roadmap({ id: "r1" }));
  assert.equal(await deleteRoadmap("missing", ALICE, SUBJECT_1), false);
});

test("an empty roadmap file (whitespace only) reads as an empty list", async () => {
  await writeFile(FILE, "   \n");
  assert.deepEqual(await listRoadmaps(ALICE, SUBJECT_1), []);
});

test("a bare array of roadmaps (older shape) is still read", async () => {
  await writeFile(FILE, JSON.stringify([roadmap({ id: "old-shape" })]));
  assert.deepEqual((await listRoadmaps(ALICE, SUBJECT_1)).map((r) => r.id), ["old-shape"]);
});

test("records saved before subpoints could nest get an empty subtopics array on read", async () => {
  const legacy = roadmap({ id: "r1" });
  (legacy as unknown as { main_topics: unknown[] }).main_topics = [
    { id: "p", title: "Scales", done: false, subtopics: [{ id: "s", title: "C major", done: true }] },
  ];
  await writeFile(FILE, JSON.stringify({ roadmaps: [legacy] }));
  const [found] = await listRoadmaps(ALICE, SUBJECT_1);
  assert.deepEqual(found.main_topics[0].subtopics[0].subtopics, []);
});

test("a file with an unexpected shape throws and is not overwritten by a later write", async () => {
  await writeFile(FILE, JSON.stringify({ something: "else" }));
  await assert.rejects(listRoadmaps(ALICE, SUBJECT_1), /unexpected shape/);
  await assert.rejects(insertRoadmap(roadmap({ id: "r2" })), /unexpected shape/);
  assert.equal(await readFile2(), JSON.stringify({ something: "else" }));
});

async function readFile2(): Promise<string> {
  const { readFile } = await import("node:fs/promises");
  return readFile(FILE, "utf8");
}
