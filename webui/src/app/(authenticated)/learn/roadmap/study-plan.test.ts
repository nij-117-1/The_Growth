// Tests for the Study plan (/learn/roadmap): progress rules and the per-user, per-skill store.
// The pure logic lives in features/learning/roadmap (shared with other routes), so the tests sit here.
// Run from webui/: node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/app/(authenticated)/learn/roadmap/study-plan.test.ts')"
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { writeFile, rm } from "node:fs/promises";
import path from "node:path";
import type { Roadmap, RoadmapSubtopic } from "@/features/learning/roadmap/types";
import { computeProgress, nextOpenTitle } from "@/features/learning/roadmap/lib/progress";

const point = (id: string, done: boolean, subtopics: RoadmapSubtopic[] = []): RoadmapSubtopic => ({
  id,
  title: id,
  done,
  subtopics,
});

const roadmapWith = (main_topics: RoadmapSubtopic[]): Roadmap => ({ main_topics }) as unknown as Roadmap;

test("nextOpenTitle returns the first open point in reading order", () => {
  const roadmap = roadmapWith([
    point("a", true, [point("a1", true), point("a2", false)]),
    point("b", false),
  ]);
  assert.equal(nextOpenTitle(roadmap), "a2");
});

test("nextOpenTitle returns null when every point is done", () => {
  assert.equal(nextOpenTitle(roadmapWith([point("a", true, [point("a1", true)])])), null);
});

test("nextOpenTitle returns null for an empty roadmap (empty state)", () => {
  assert.equal(nextOpenTitle(roadmapWith([])), null);
});

test("computeProgress counts points at every depth and rounds the percent", () => {
  const roadmap = roadmapWith([point("a", true, [point("a1", false)]), point("b", false)]);
  assert.deepEqual(computeProgress(roadmap), { done: 1, total: 3, percent: 33 });
});

test("computeProgress reports 0 percent, not NaN, for an empty roadmap", () => {
  assert.deepEqual(computeProgress(roadmapWith([])), { done: 0, total: 0, percent: 0 });
});

// ---- Store: owner and master-subject scope ----
// lib/db.ts reads DATA_DIR when it first loads, so point it at a scratch folder and load it lazily.

const scratch = mkdtempSync(path.join("/tmp/opencode", "study-plan-"));
const storeFile = path.join(scratch, "roadmaps.json");
process.env.DATA_DIR = scratch;
after(() => rm(scratch, { recursive: true, force: true }));

async function loadDb() {
  return import("@/features/learning/roadmap/lib/db");
}

const record = (id: string, owner: string, masterSubjectId: string | undefined) =>
  ({ id, owner, masterSubjectId, subject: id, main_topics: [], updatedAt: "2026-01-01T00:00:00.000Z" }) as unknown as Roadmap;

const scopeFor = (activeId: string | null) => ({ activeId, legacyId: "subject-1" });

test("listRoadmaps returns only the owner's roadmaps in the active subject", async () => {
  const db = await loadDb();
  await writeFile(
    storeFile,
    JSON.stringify({
      roadmaps: [
        record("mine-s1", "alice", "subject-1"),
        record("mine-s2", "alice", "subject-2"),
        record("theirs-s1", "bob", "subject-1"),
      ],
    }),
  );
  const list = await db.listRoadmaps("alice", scopeFor("subject-1"));
  assert.deepEqual(list.map((r) => r.id), ["mine-s1"]);
});

test("listRoadmaps treats an untagged (legacy) roadmap as the oldest subject's", async () => {
  const db = await loadDb();
  await writeFile(storeFile, JSON.stringify({ roadmaps: [record("legacy", "alice", undefined)] }));
  assert.deepEqual((await db.listRoadmaps("alice", scopeFor("subject-1"))).map((r) => r.id), ["legacy"]);
  assert.deepEqual(await db.listRoadmaps("alice", scopeFor("subject-2")), []);
});

test("listRoadmaps returns an empty list when no subject is active or the file is missing", async () => {
  const db = await loadDb();
  await writeFile(storeFile, JSON.stringify({ roadmaps: [record("mine-s1", "alice", "subject-1")] }));
  assert.deepEqual(await db.listRoadmaps("alice", scopeFor(null)), []);
  await rm(storeFile, { force: true });
  assert.deepEqual(await db.listRoadmaps("alice", scopeFor("subject-1")), []);
});

test("listRoadmaps throws instead of hiding a damaged store (error path)", async () => {
  const db = await loadDb();
  await writeFile(storeFile, "{ not json");
  await assert.rejects(db.listRoadmaps("alice", scopeFor("subject-1")), /damaged/);
});
