import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeSession } from "../../../practice/practice-log/lib/sessions";
import { studyLinks } from "./links";
import { addLogEntry, logEntryId, removeLogEntry } from "./log-entry";

const session = {
  pathId: "11111111-1111-1111-1111-111111111111",
  checkpointId: "22222222-2222-2222-2222-222222222222",
  date: "2026-01-10",
  minutes: 40,
  topic: "Tie a surgical knot",
  phase: "practise" as const,
};

test("marking the same session twice counts once", () => {
  const first = addLogEntry([], session, "2026-01-10T10:00:00.000Z");
  assert.equal(first.outcome, "added");
  const again = addLogEntry(first.list, { ...session, minutes: 60 }, "2026-01-10T11:00:00.000Z");
  assert.equal(again.outcome, "already");
  assert.equal(again.list, first.list);
  assert.equal(normalizeSession(first.list[0])?.id, logEntryId(session));
  assert.notEqual(logEntryId(session), logEntryId({ ...session, date: "2026-01-11" }));
});

test("a session logged by hand the same day is not added again", () => {
  const [auto] = addLogEntry([], session, "2026-01-10T10:00:00.000Z").list;
  const manual = { ...auto, id: "manual", subject: "tie a surgical KNOT" };
  assert.equal(addLogEntry([manual], session, "x").outcome, "already");
});

test("undo removes only an untouched automatic entry", () => {
  const { list } = addLogEntry([], session, "2026-01-10T10:00:00.000Z");
  assert.deepEqual(removeLogEntry(list, session), { list: [], outcome: "removed" });
  const edited = [{ ...list[0], effort: 8, updatedAt: "2026-01-10T12:00:00.000Z" }];
  assert.equal(removeLogEntry(edited, session).outcome, "kept");
});

test("study links carry the topic safely", () => {
  const links = studyLinks("A & B? #1");
  assert.equal(links.length, 3);
  const withTopic = links.filter((link) => new URL(link.href, "http://x").searchParams.has("topic"));
  assert.equal(withTopic.length, 2, "the two review and tutor links carry the topic");
  for (const link of withTopic) assert.equal(new URL(link.href, "http://x").searchParams.get("topic"), "A & B? #1");
  assert.ok(!new URL(links[0].href, "http://x").searchParams.has("topic"), "the explain agent link takes no topic");
});
