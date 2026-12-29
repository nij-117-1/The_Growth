/**
 * Tests for the Practice Log store: owner scoping and master-subject scoping, using the real
 * user-data files under the temp DATA_DIR set by run-test.cjs. Fake users only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { updateMasterSubjectFile } from "../../../master-subject/lib/store";
import type { MasterSubjectScope } from "../../../master-subject/lib/scope";
import { readUserData, writeUserData } from "../../../user-data/lib/user-data-store";
import type { PracticeSession } from "../types";
import { addDays, localDay } from "./dates";
import { loadPracticeLogData, resolveToday } from "./data";
import { readSessions, updateSessions } from "./store";

const ALICE = "alice-test";
const BOB = "bob-test";
const CREATED = "2026-12-01T10:00:00.000Z";

function session(id: string, date: string, extra: Partial<PracticeSession> = {}): PracticeSession {
  return {
    id,
    date,
    subject: "Thai boxing",
    minutes: 30,
    focus: "",
    type: "drill",
    effort: 5,
    feel: 3,
    notes: "",
    createdAt: CREATED,
    updatedAt: CREATED,
    ...extra,
  };
}

/** Creates two subjects for a user: `first` (oldest, owns legacy records) and `second`. */
async function seedSubjects(username: string, activeIndex: 0 | 1): Promise<{ first: string; second: string; scope: MasterSubjectScope }> {
  const first = `${username}-first`;
  const second = `${username}-second`;
  const stamp = { createdAt: CREATED, updatedAt: CREATED };
  const profile = {};
  await updateMasterSubjectFile(username, (file) => {
    file.subjects = [
      { id: first, name: "Muay Thai", description: "", kind: "physical", profile, ...stamp },
      { id: second, name: "Drawing", description: "", kind: "creative", profile, ...stamp },
    ] as typeof file.subjects;
    file.activeId = activeIndex === 0 ? first : second;
  });
  return { first, second, scope: { activeId: activeIndex === 0 ? first : second, legacyId: first } };
}

test("readSessions gives an empty list when the user has no practice data", async () => {
  const { scope } = await seedSubjects("empty-user-test", 0);
  assert.deepEqual(await readSessions("empty-user-test", scope), []);
});

test("updateSessions tags new sessions with the active subject and reads them newest first", async () => {
  const { first, scope } = await seedSubjects("tag-user-test", 0);
  await updateSessions("tag-user-test", scope, (current) => [
    ...current,
    session("s-old", "2026-12-10"),
    session("s-new", "2026-12-20"),
  ]);
  const list = await readSessions("tag-user-test", scope);
  assert.deepEqual(list.map((s) => s.id), ["s-new", "s-old"]);
  assert.ok(list.every((s) => s.masterSubjectId === first));
});

test("sessions of another subject are hidden from the active subject and kept exactly as stored", async () => {
  const user = "subject-user-test";
  const { first, second, scope: firstScope } = await seedSubjects(user, 0);
  await updateSessions(user, firstScope, (current) => [...current, session("in-first", "2026-12-10")]);

  const secondScope: MasterSubjectScope = { activeId: second, legacyId: first };
  await updateSessions(user, secondScope, (current) => [...current, session("in-second", "2026-12-11")]);

  assert.deepEqual((await readSessions(user, secondScope)).map((s) => s.id), ["in-second"]);
  assert.deepEqual((await readSessions(user, firstScope)).map((s) => s.id), ["in-first"]);

  // Saving under the second subject must not drop or change the first subject's session.
  await updateSessions(user, secondScope, (current) => current.filter((s) => s.id !== "in-second"));
  assert.deepEqual((await readSessions(user, firstScope)).map((s) => s.id), ["in-first"]);
});

test("untagged older records belong to the legacy (oldest) subject only", async () => {
  const user = "legacy-user-test";
  const { first, second, scope: firstScope } = await seedSubjects(user, 0);
  // Written by an older version: no masterSubjectId on the record.
  await writeUserData(user, "practice-log", [session("legacy-1", "2026-12-05")]);

  assert.deepEqual((await readSessions(user, firstScope)).map((s) => s.id), ["legacy-1"]);
  const secondScope: MasterSubjectScope = { activeId: second, legacyId: first };
  assert.deepEqual(await readSessions(user, secondScope), []);
});

test("updateSessions refuses to run with no active subject", async () => {
  const user = "no-subject-user-test";
  const scope: MasterSubjectScope = { activeId: null, legacyId: null };
  await assert.rejects(
    () => updateSessions(user, scope, (current) => [...current, session("x", "2026-12-01")]),
    /Choose a master subject first/,
  );
  assert.deepEqual(await readSessions(user, scope), []);
});

test("users cannot see each other's sessions", async () => {
  const { scope: aliceScope } = await seedSubjects(ALICE, 0);
  const { scope: bobScope } = await seedSubjects(BOB, 0);
  await updateSessions(ALICE, aliceScope, (current) => [...current, session("alice-only", "2026-12-10")]);

  assert.deepEqual((await readSessions(ALICE, aliceScope)).map((s) => s.id), ["alice-only"]);
  assert.deepEqual(await readSessions(BOB, bobScope), []);
});

test("invalid stored records are not returned, and survive an update untouched", async () => {
  const user = "junk-user-test";
  const { scope } = await seedSubjects(user, 0);
  const junk = { id: "junk-1", date: "not-a-day", minutes: 30 };
  await writeUserData(user, "practice-log", [junk, session("ok-1", "2026-12-02")]);

  assert.deepEqual((await readSessions(user, scope)).map((s) => s.id), ["ok-1"]);
  await updateSessions(user, scope, (current) => [...current, session("ok-2", "2026-12-03")]);
  const raw = await readUserData<unknown[]>(user, "practice-log", []);
  assert.ok(raw.some((r) => (r as { id?: string }).id === "junk-1"));
  assert.deepEqual((await readSessions(user, scope)).map((s) => s.id), ["ok-2", "ok-1"]);
});

test("resolveToday trusts a client day within 2 days of the server, and ignores anything else", () => {
  const server = localDay(new Date());
  assert.equal(resolveToday(server), server);
  assert.equal(resolveToday(addDays(server, 2)), addDays(server, 2));
  assert.equal(resolveToday(addDays(server, -2)), addDays(server, -2));
  assert.equal(resolveToday(addDays(server, 3)), server);
  assert.equal(resolveToday(addDays(server, -3)), server);
  assert.equal(resolveToday("2020-01-01"), server);
  assert.equal(resolveToday("not-a-day"), server);
  assert.equal(resolveToday(undefined), server);
  assert.equal(resolveToday(20261221), server);
});

test("loadPracticeLogData shows the active subject's sessions to their owner only", async () => {
  const { scope } = await seedSubjects("load-owner-test", 0);
  await updateSessions("load-owner-test", scope, (current) => [...current, session("own-1", "2026-12-04", { minutes: 45 })]);
  const data = await loadPracticeLogData("load-owner-test");
  assert.equal(data.subject?.name, "Muay Thai");
  assert.deepEqual(data.sessions.map((s) => s.id), ["own-1"]);
  assert.equal(data.insights.totalSessions, 1);

  const stranger = await loadPracticeLogData("load-stranger-test");
  assert.equal(stranger.subject, null);
  assert.deepEqual(stranger.sessions, []);
});

test("the same session id can be saved under a second subject (My Path logs the same checkpoint again)", async () => {
  const user = "shared-id-user-test";
  const { first, second, scope: firstScope } = await seedSubjects(user, 0);
  await updateSessions(user, firstScope, (current) => [...current, session("path-same", "2026-12-10")]);

  const secondScope: MasterSubjectScope = { activeId: second, legacyId: first };
  await updateSessions(user, secondScope, (current) => [...current, session("path-same", "2026-12-10")]);

  assert.deepEqual((await readSessions(user, secondScope)).map((s) => s.id), ["path-same"]);
  assert.deepEqual((await readSessions(user, firstScope)).map((s) => s.id), ["path-same"]);
});
