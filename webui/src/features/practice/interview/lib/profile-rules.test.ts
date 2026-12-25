/**
 * Tests for the interview profile pure rules. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/interview/lib/profile-rules.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_PROFILE_INTERVIEWS, type InterviewProfile, type InterviewSummary } from "../types/profile";
import { canAddProfile, findOwnedIndex, parseProfilesFile, withInterview } from "./profile-rules";

test("canAddProfile allows a new profile only below the limit", () => {
  assert.equal(canAddProfile(0, 50), true);
  assert.equal(canAddProfile(49, 50), true);
  assert.equal(canAddProfile(50, 50), false);
  assert.equal(canAddProfile(51, 50), false);
});

function summary(id: string): InterviewSummary {
  return {
    id,
    finishedAt: "2026-01-01T00:00:00.000Z",
    questionsAnswered: 1,
    maxQuestions: 1,
    overallScore: 5,
    trend: null,
    strongAreas: [],
    weakAreas: [],
    log: [],
  };
}

function profile(overrides: Partial<InterviewProfile> = {}): InterviewProfile {
  return {
    id: "p1",
    owner: "alice",
    name: "Candidate",
    experience: "2 years",
    skills: "TypeScript",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

test("withInterview adds the newest interview first", () => {
  const next = withInterview(profile({ interviews: [summary("a")] }), summary("b"));
  assert.deepEqual(next.interviews?.map((item) => item.id), ["b", "a"]);
});

test("withInterview returns the same profile when the interview id is already recorded", () => {
  const current = profile({ interviews: [summary("a")] });
  assert.equal(withInterview(current, summary("a")), current);
});

test("withInterview keeps only the newest MAX_PROFILE_INTERVIEWS", () => {
  let current = profile();
  const total = MAX_PROFILE_INTERVIEWS + 5;
  for (let i = 0; i < total; i++) current = withInterview(current, summary(`s${i}`));
  const ids = current.interviews?.map((item) => item.id) ?? [];
  assert.equal(ids.length, MAX_PROFILE_INTERVIEWS);
  assert.equal(ids[0], `s${total - 1}`);
  assert.equal(ids[ids.length - 1], `s${total - MAX_PROFILE_INTERVIEWS}`);
  // Repeating the newest id after the cap leaves the list alone.
  assert.equal(withInterview(current, summary(`s${total - 1}`)), current);
});

test("findOwnedIndex only matches the owner's profile", () => {
  const list = [profile({ id: "p1", owner: "alice" }), profile({ id: "p2", owner: "bob" })];
  assert.equal(findOwnedIndex(list, "p2", "bob"), 1);
  assert.equal(findOwnedIndex(list, "p2", "alice"), -1);
  assert.equal(findOwnedIndex(list, "missing", "alice"), -1);
});

test("parseProfilesFile: blank is an empty list", () => {
  assert.deepEqual(parseProfilesFile("  \n"), []);
});

test("parseProfilesFile: valid file returns its profiles", () => {
  const stored = { profiles: [profile()] };
  assert.deepEqual(parseProfilesFile(JSON.stringify(stored)), stored.profiles);
});

test("parseProfilesFile: damaged JSON throws, so it is never overwritten", () => {
  assert.throws(() => parseProfilesFile("{not json"), /damaged/);
});

test("parseProfilesFile: wrong shape throws", () => {
  assert.throws(() => parseProfilesFile(JSON.stringify({ items: [] })), /unexpected shape/);
});

console.log("profile-rules.test.ts: all checks passed");
