import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  appendSegment,
  createSession,
  deleteSession,
  getSession,
  listSessions,
  mutateSession,
  setNotes,
  SessionLimitError,
} from "./store";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import type { SessionNotes, TranscriptSegment, TranscriptSession } from "../types";

// Keep every user's file in a folder the runner removes after the run.
const ROOT = path.join(process.env.DATA_DIR ?? "/tmp", "live-transcription-user-data");
process.env.USER_DATA_DIR = ROOT;

const ALICE = "alice";
const BOB = "bob";
const fileOf = (user: string) => path.join(ROOT, user, "live-transcription.json");
const rawSessions = (user: string) => JSON.parse(fs.readFileSync(fileOf(user), "utf8")).sessions as unknown[];

const seg = (index: number, text: string): TranscriptSegment => ({
  index,
  text,
  language: "en",
  createdAt: "2026-12-29T10:00:00.000Z",
});

const NOTES: SessionNotes = {
  summary: "A short talk about budgets.",
  keyPoints: ["Budgets are reviewed monthly"],
  actionItems: [],
  openQuestions: [],
  generatedAt: "2026-12-29T10:05:00.000Z",
};

test("empty state: a user with no file has no sessions", async () => {
  assert.deepEqual(await listSessions("nobody-yet"), []);
  assert.equal(await getSession("nobody-yet", "missing"), null);
});

test("happy path: a created session is listed and can be read back", async () => {
  const created = await createSession(ALICE, "Team stand-up");
  assert.equal(created.title, "Team stand-up");
  assert.deepEqual(created.segments, []);
  assert.equal(created.notes, null);

  const listed = await listSessions(ALICE);
  assert.deepEqual(
    listed.map((s) => s.id),
    [created.id],
  );
  assert.equal((await getSession(ALICE, created.id))?.title, "Team stand-up");
});

test("owner scoping: another user cannot read, rename, note, or delete a session", async () => {
  const mine = await createSession("owner-a", "Private lecture");

  assert.equal(await getSession("owner-b", mine.id), null);
  assert.equal(await mutateSession("owner-b", mine.id, (s) => { s.title = "Hacked"; }), null);
  assert.equal(await setNotes("owner-b", mine.id, NOTES), null);
  assert.deepEqual(await listSessions("owner-b"), []);

  await deleteSession("owner-b", mine.id);
  const still = await getSession("owner-a", mine.id);
  assert.equal(still?.title, "Private lecture");
  assert.equal(still?.notes, null);
});

test("listing is newest first by updatedAt", async () => {
  const older = await createSession("order-user", "Older");
  const newer = await createSession("order-user", "Newer");
  await mutateSession("order-user", older.id, (s) => {
    s.title = "Older, touched last";
  });
  const titles = (await listSessions("order-user")).map((s) => s.id);
  assert.equal(titles[0], older.id, "the session updated last comes first");
  assert.equal(titles[1], newer.id);
});

test("segments are kept in index order, whatever order the replies arrive in", async () => {
  const s = await createSession("seg-order", "Order test");
  await appendSegment("seg-order", s.id, seg(2, "third"));
  await appendSegment("seg-order", s.id, seg(0, "first"));
  await appendSegment("seg-order", s.id, seg(1, "second"));
  const saved = await getSession("seg-order", s.id);
  assert.deepEqual(
    saved?.segments.map((x) => x.text),
    ["first", "second", "third"],
  );
});

test("a retried segment with an existing index is ignored, not duplicated", async () => {
  const s = await createSession("dupe-user", "Dupes");
  await appendSegment("dupe-user", s.id, seg(0, "hello there"));
  await appendSegment("dupe-user", s.id, seg(0, "hello there again"));
  const saved = await getSession("dupe-user", s.id);
  assert.equal(saved?.segments.length, 1);
  assert.equal(saved?.segments[0].text, "hello there");
});

test("appendSegment returns null for a session that does not exist", async () => {
  assert.equal(await appendSegment(ALICE, "ses-does-not-exist", seg(0, "text")), null);
});

test("an automatic title is replaced by the first spoken words", async () => {
  const s = await createSession("title-auto", "Session 29 Dec 2026, 10:00");
  const updated = await appendSegment("title-auto", s.id, seg(0, "  Plan the quarterly budget review  "));
  assert.equal(updated?.title, "Plan the quarterly budget review");
});

test("a title the user chose is kept when speech arrives", async () => {
  const s = await createSession("title-kept", "My own name");
  const updated = await appendSegment("title-kept", s.id, seg(0, "Something else entirely"));
  assert.equal(updated?.title, "My own name");
});

test("an automatic title stays when the first segment has no words", async () => {
  const s = await createSession("title-blank", "Session 29 Dec 2026, 10:00");
  const updated = await appendSegment("title-blank", s.id, seg(0, "   "));
  assert.equal(updated?.title, "Session 29 Dec 2026, 10:00");
});

test("notes are saved on the session and survive a later segment", async () => {
  const s = await createSession("notes-user", "Notes");
  await setNotes("notes-user", s.id, NOTES);
  await appendSegment("notes-user", s.id, seg(0, "A later line"));
  assert.deepEqual((await getSession("notes-user", s.id))?.notes, NOTES);
});

test("deleting one session leaves the others, and deleting an unknown id is harmless", async () => {
  const keep = await createSession("del-user", "Keep");
  const drop = await createSession("del-user", "Drop");
  await deleteSession("del-user", drop.id);
  await deleteSession("del-user", "ses-unknown");
  assert.deepEqual(
    (await listSessions("del-user")).map((s) => s.id),
    [keep.id],
  );
});

test("limit: a user at 200 sessions is refused and nothing is dropped", async () => {
  const full: TranscriptSession[] = Array.from({ length: 200 }, (_, i) => ({
    id: `full-${i}`,
    title: `Session ${i}`,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    segments: [],
    notes: null,
  }));
  await writeUserData("limit-user", "live-transcription", { sessions: full });

  await assert.rejects(createSession("limit-user", "One too many"), SessionLimitError);
  assert.equal(rawSessions("limit-user").length, 200);
});

test("damaged file: reads and writes both fail, and the damaged file is left as it was", async () => {
  fs.mkdirSync(path.join(ROOT, "damaged"), { recursive: true });
  fs.writeFileSync(fileOf("damaged"), "{not json", "utf8");

  await assert.rejects(listSessions("damaged"));
  await assert.rejects(createSession("damaged", "New"));
  assert.equal(fs.readFileSync(fileOf("damaged"), "utf8"), "{not json");
});

test("a file without a sessions list is refused and not overwritten", async () => {
  fs.mkdirSync(path.join(ROOT, "no-list"), { recursive: true });
  fs.writeFileSync(fileOf("no-list"), JSON.stringify({ other: true }), "utf8");

  await assert.rejects(listSessions("no-list"), /could not be read/);
  await assert.rejects(createSession("no-list", "New"), /Nothing was changed/);
  assert.deepEqual(JSON.parse(fs.readFileSync(fileOf("no-list"), "utf8")), { other: true });
});

test("a damaged session missing updatedAt does not stop the rest of the list loading", async () => {
  const good: TranscriptSession = {
    id: "good-1",
    title: "Good",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    segments: [],
    notes: null,
  };
  const noUpdated = { id: "no-updated", title: "Damaged", createdAt: "2026-01-01T00:00:00.000Z", segments: [], notes: null };
  await writeUserData("no-updated-user", "live-transcription", { sessions: [good, noUpdated, { ...good, id: "good-2" }] });

  const ids = (await listSessions("no-updated-user")).map((s) => s.id);
  assert.deepEqual(ids.sort(), ["good-1", "good-2"]);
});

test("invalid entries are hidden from the list but kept when the file is written", async () => {
  const valid: TranscriptSession = {
    id: "valid-1",
    title: "Valid",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    segments: [],
    notes: null,
  };
  const junk = { foo: 1 };
  await writeUserData("mixed-user", "live-transcription", { sessions: [junk, valid] });

  assert.deepEqual(
    (await listSessions("mixed-user")).map((s) => s.id),
    ["valid-1"],
  );
  await createSession("mixed-user", "Added");
  assert.equal(rawSessions("mixed-user").length, 3, "the unreadable entry is still in the file");
});
