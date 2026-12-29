/**
 * Tests for the interview profile store: owner scoping, the per-owner limit, concurrent creates,
 * and damaged-file handling. Uses the real JSON store under a temp DATA_DIR (set by the runner).
 * Run from webui/ with: node /tmp/opencode/run-test.cjs src/features/practice/interview/lib/profile-db.test.ts
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import { dataPath } from "@/lib/data-dir";
import type { InterviewProfile, InterviewSummary } from "../types/profile";
import {
  appendProfileInterview,
  countProfiles,
  deleteProfile,
  insertProfile,
  insertProfileWithinLimit,
  listProfiles,
  updateProfile,
} from "./profile-db";

const STORE = dataPath("interview-profiles.json");

beforeEach(async () => {
  await fs.rm(STORE, { force: true });
});

function profile(overrides: Partial<InterviewProfile> = {}): InterviewProfile {
  return {
    id: "p1",
    owner: "alice",
    name: "Sample Candidate",
    experience: "2 years of backend work",
    skills: "TypeScript, SQL",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function summary(id: string): InterviewSummary {
  return {
    id,
    finishedAt: "2026-01-02T00:00:00.000Z",
    questionsAnswered: 2,
    maxQuestions: 5,
    overallScore: 6,
    trend: null,
    strongAreas: [],
    weakAreas: ["sql"],
    log: [],
  };
}

test("listProfiles and countProfiles are empty when no file exists", async () => {
  assert.deepEqual(await listProfiles("alice"), []);
  assert.equal(await countProfiles("alice"), 0);
});

test("listProfiles returns only the owner's profiles", async () => {
  await insertProfile(profile({ id: "a1", owner: "alice" }));
  await insertProfile(profile({ id: "b1", owner: "bob" }));
  const alice = await listProfiles("alice");
  assert.deepEqual(alice.map((item) => item.id), ["a1"]);
  assert.deepEqual((await listProfiles("bob")).map((item) => item.id), ["b1"]);
  assert.equal(await countProfiles("nobody"), 0);
});

test("listProfiles sorts newest updatedAt first", async () => {
  await insertProfile(profile({ id: "old", updatedAt: "2026-01-01T00:00:00.000Z" }));
  await insertProfile(profile({ id: "new", updatedAt: "2026-03-01T00:00:00.000Z" }));
  await insertProfile(profile({ id: "mid", updatedAt: "2026-02-01T00:00:00.000Z" }));
  assert.deepEqual((await listProfiles("alice")).map((item) => item.id), ["new", "mid", "old"]);
});

test("insertProfileWithinLimit adds up to the limit, then refuses", async () => {
  assert.deepEqual(await insertProfileWithinLimit(profile({ id: "1" }), "alice", 2), { ok: true });
  assert.deepEqual(await insertProfileWithinLimit(profile({ id: "2" }), "alice", 2), { ok: true });
  assert.deepEqual(await insertProfileWithinLimit(profile({ id: "3" }), "alice", 2), { ok: false, reason: "limit" });
  assert.equal(await countProfiles("alice"), 2);
});

test("insertProfileWithinLimit does not count other owners toward the limit", async () => {
  await insertProfileWithinLimit(profile({ id: "b1", owner: "bob" }), "bob", 1);
  assert.deepEqual(await insertProfileWithinLimit(profile({ id: "a1" }), "alice", 1), { ok: true });
});

test("concurrent creates cannot exceed the limit", async () => {
  const results = await Promise.all(
    Array.from({ length: 5 }, (_, i) => insertProfileWithinLimit(profile({ id: `c${i}` }), "alice", 3)),
  );
  assert.equal(results.filter((result) => result.ok).length, 3);
  assert.equal(await countProfiles("alice"), 3);
});

test("updateProfile changes the owner's profile", async () => {
  await insertProfile(profile({ id: "p1", owner: "alice" }));
  const updated = await updateProfile(
    "p1",
    "alice",
    { name: "Renamed", experience: "4 years", skills: "Go" },
    "2026-05-01T00:00:00.000Z",
  );
  assert.equal(updated?.name, "Renamed");
  assert.equal(updated?.updatedAt, "2026-05-01T00:00:00.000Z");
  assert.equal(updated?.createdAt, "2026-01-01T00:00:00.000Z");
  assert.equal((await listProfiles("alice"))[0].skills, "Go");
});

test("updateProfile refuses another owner's profile and leaves it unchanged", async () => {
  await insertProfile(profile({ id: "p1", owner: "alice", name: "Original" }));
  const result = await updateProfile("p1", "bob", { name: "Hijacked", experience: "x", skills: "x" }, "2026-05-01T00:00:00.000Z");
  assert.equal(result, null);
  assert.equal((await listProfiles("alice"))[0].name, "Original");
});

test("updateProfile returns null for an unknown id", async () => {
  assert.equal(await updateProfile("missing", "alice", { name: "a", experience: "b", skills: "c" }, "2026-05-01T00:00:00.000Z"), null);
});

test("appendProfileInterview records an interview on the owner's profile", async () => {
  await insertProfile(profile({ id: "p1", owner: "alice" }));
  const next = await appendProfileInterview("p1", "alice", summary("2026-01-02T10:00:00.000Z"));
  assert.deepEqual(next?.interviews?.map((item) => item.id), ["2026-01-02T10:00:00.000Z"]);
  assert.equal((await listProfiles("alice"))[0].interviews?.length, 1);
});

test("appendProfileInterview refuses another owner's profile", async () => {
  await insertProfile(profile({ id: "p1", owner: "alice" }));
  assert.equal(await appendProfileInterview("p1", "bob", summary("s1")), null);
  assert.equal((await listProfiles("alice"))[0].interviews, undefined);
});

test("appendProfileInterview with a repeated interview id does not duplicate it", async () => {
  await insertProfile(profile({ id: "p1", owner: "alice" }));
  await appendProfileInterview("p1", "alice", summary("s1"));
  const again = await appendProfileInterview("p1", "alice", summary("s1"));
  assert.equal(again?.interviews?.length, 1);
});

test("deleteProfile removes only the owner's profile", async () => {
  await insertProfile(profile({ id: "p1", owner: "alice" }));
  assert.equal(await deleteProfile("p1", "bob"), false);
  assert.equal(await countProfiles("alice"), 1);
  assert.equal(await deleteProfile("p1", "alice"), true);
  assert.equal(await countProfiles("alice"), 0);
  assert.equal(await deleteProfile("p1", "alice"), false);
});

test("a damaged store throws on read and is not overwritten by a write", async () => {
  await fs.writeFile(STORE, "{not json", "utf8");
  await assert.rejects(listProfiles("alice"), /damaged/);
  await assert.rejects(insertProfile(profile({ id: "x" })), /damaged/);
  assert.equal(await fs.readFile(STORE, "utf8"), "{not json");
});

test("a store with the wrong shape throws and is not overwritten", async () => {
  await fs.writeFile(STORE, JSON.stringify({ items: [] }), "utf8");
  await assert.rejects(insertProfileWithinLimit(profile({ id: "x" }), "alice", 5), /unexpected shape/);
  assert.equal(await fs.readFile(STORE, "utf8"), JSON.stringify({ items: [] }));
});
