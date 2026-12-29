/**
 * Tests for the Mastery server actions: owner scoping, field and topic limits, input checks, the
 * "add a topic first" path of an exam, and removing a topic clears its mistakes. The signed-in user
 * comes from the session cookie, so the identity lookup is stubbed. Nothing here calls a model: every
 * exam or room path used stops before the model call. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/path/mastery/actions.test.ts
 */
import { before, test } from "node:test";
import assert from "node:assert/strict";
import type { MasteryDoc, MasteryResponse } from "./types";
import { LIMITS } from "./types";

let signedInAs = "mastery-alice";

let actions: typeof import("./actions");
let roomActions: typeof import("./room-actions");
before(async () => {
  const guard = (await import("@/features/identity/lib/auth-guard")) as unknown as { validateIdentity: unknown };
  guard.validateIdentity = async () => ({ username: signedInAs, email: "", groups: [], mustChangePassword: false });
  actions = await import("./actions");
  roomActions = await import("./room-actions");
});

const SOURCE = "Offer and acceptance must match in terms before a contract is formed.";

function ok(result: MasteryResponse): MasteryDoc {
  assert.equal(result.ok, true, result.ok ? "" : result.error);
  if (!result.ok) throw new Error("unreachable");
  return result.doc;
}

function failure(result: MasteryResponse): string {
  assert.equal(result.ok, false);
  if (result.ok) throw new Error("unreachable");
  return result.error;
}

test("empty state: a new learner has no fields, and changing a topic is refused with a reload message", async () => {
  signedInAs = "mastery-empty";
  assert.equal(failure(await actions.selectFieldAction("missing-field")), "That field no longer exists. Reload the page.");
  assert.equal(failure(await actions.addTopicAction("missing-field", "Offer")), "That field no longer exists. Reload the page.");
  assert.equal(failure(await actions.draftTopicsAction("missing-field")), "That field no longer exists. Reload the page.");
});

test("happy path: a field is added, becomes active, and takes topics and a source", async () => {
  signedInAs = "mastery-happy";
  const added = ok(await actions.addFieldAction("  Contract law  "));
  assert.equal(added.fields.length, 1);
  const fieldId = added.fields[0].id;
  assert.equal(added.fields[0].name, "Contract law");
  assert.equal(added.activeId, fieldId);

  const withTopic = ok(await actions.addTopicAction(fieldId, "Offer"));
  assert.deepEqual(withTopic.fields[0].topics.map((topic) => topic.title), ["Offer"]);
  assert.equal(withTopic.fields[0].topics[0].level, 0);

  const withSource = ok(await actions.addSourceAction(fieldId, "Textbook", SOURCE));
  assert.equal(withSource.fields[0].sources.length, 1);
  assert.equal(withSource.fields[0].sources[0].title, "Textbook");
});

test("duplicate topics are ignored whatever their case, and blank topics are refused", async () => {
  signedInAs = "mastery-dupes";
  const fieldId = ok(await actions.addFieldAction("Cooking")).fields[0].id;
  ok(await actions.addTopicAction(fieldId, "Emulsion"));
  const again = ok(await actions.addTopicAction(fieldId, "  emulsion  "));
  assert.equal(again.fields[0].topics.length, 1);
  assert.match(failure(await actions.addTopicAction(fieldId, "   ")), /missing or too long/);
});

test("invalid input is refused before anything is saved", async () => {
  signedInAs = "mastery-invalid";
  assert.match(failure(await actions.addFieldAction("   ")), /missing or too long/);
  assert.match(failure(await actions.addFieldAction("x".repeat(LIMITS.name + 1))), /missing or too long/);

  const fieldId = ok(await actions.addFieldAction("Biology")).fields[0].id;
  assert.match(failure(await actions.addSourceAction(fieldId, "Notes", "Too short.")), /missing or too long/);
  const doc = ok(await actions.selectFieldAction(fieldId));
  assert.equal(doc.fields[0].sources.length, 0);
});

test("limits: a learner cannot add an eleventh field or a sixty-first topic", async () => {
  signedInAs = "mastery-limits";
  let fieldId = "";
  for (let i = 0; i < LIMITS.fields; i++) fieldId = ok(await actions.addFieldAction(`Field ${i}`)).activeId;
  assert.match(failure(await actions.addFieldAction("One too many")), /You can keep 10 fields/);

  const topics = Array.from({ length: LIMITS.topics }, (_, i) => `Topic ${i}`);
  let doc = ok(await actions.selectFieldAction(fieldId));
  for (const title of topics) doc = ok(await actions.addTopicAction(fieldId, title));
  assert.equal(doc.fields.find((field) => field.id === fieldId)?.topics.length, LIMITS.topics);
  assert.equal(failure(await actions.addTopicAction(fieldId, "Topic 61")), "This field has the most topics it can hold.");
});

test("owner scoping: another learner cannot see, change or remove this learner's fields", async () => {
  signedInAs = "mastery-owner-a";
  const fieldId = ok(await actions.addFieldAction("Private field")).fields[0].id;
  ok(await actions.addTopicAction(fieldId, "Secret topic"));

  signedInAs = "mastery-owner-b";
  assert.equal(failure(await actions.selectFieldAction(fieldId)), "That field no longer exists. Reload the page.");
  assert.equal(failure(await actions.addTopicAction(fieldId, "Intrusion")), "That field no longer exists. Reload the page.");
  assert.equal(failure(await actions.addSourceAction(fieldId, "Stolen", SOURCE)), "That field no longer exists. Reload the page.");
  // Removing an unknown field is a no-op for b: b's own list stays empty and a's field is untouched.
  const removed = ok(await actions.removeFieldAction(fieldId));
  assert.deepEqual(removed, { activeId: "", fields: [] });

  signedInAs = "mastery-owner-a";
  const mine = ok(await actions.selectFieldAction(fieldId));
  assert.deepEqual(mine.fields[0].topics.map((topic) => topic.title), ["Secret topic"]);
  assert.equal(mine.fields[0].sources.length, 0);
});

test("removing a topic also clears its mistakes", async () => {
  signedInAs = "mastery-remove-topic";
  const fieldId = ok(await actions.addFieldAction("Maths")).fields[0].id;
  const topicId = ok(await actions.addTopicAction(fieldId, "Fractions")).fields[0].topics[0].id;
  const seeded = await (async () => {
    const { updateMastery } = await import("./lib/store");
    return updateMastery(signedInAs, (doc) => ({
      ...doc,
      fields: doc.fields.map((field) => ({
        ...field,
        misses: [{ id: "m1", topicId, wrong: "1/2 + 1/3 = 2/5", right: "5/6", sure: true, day: "2026-01-01", fixedDay: null }],
      })),
    }));
  })();
  assert.equal(seeded.fields[0].misses.length, 1);

  const after = ok(await actions.removeTopicAction(fieldId, topicId));
  assert.equal(after.fields[0].topics.length, 0);
  assert.equal(after.fields[0].misses.length, 0);
});

test("removing the active field makes the first remaining field active, or none", async () => {
  signedInAs = "mastery-remove-field";
  const first = ok(await actions.addFieldAction("First"));
  const second = ok(await actions.addFieldAction("Second"));
  assert.equal(second.activeId, second.fields[1].id);

  const left = ok(await actions.removeFieldAction(second.fields[1].id));
  assert.equal(left.activeId, first.fields[0].id);
  const none = ok(await actions.removeFieldAction(first.fields[0].id));
  assert.deepEqual(none, { activeId: "", fields: [] });
});

test("an exam with no topic yet says to add one, and makes no model call", async () => {
  signedInAs = "mastery-no-topic";
  const fieldId = ok(await actions.addFieldAction("Empty")).fields[0].id;
  assert.equal(failure(await actions.startExamAction(fieldId, null)), "Add a topic first.");
  assert.equal(failure(await roomActions.openRoomAction(fieldId, null)), "Add a topic first.");
});

test("answering with no exam open is refused as stale, and cancelling is harmless", async () => {
  signedInAs = "mastery-stale";
  const fieldId = ok(await actions.addFieldAction("Chess")).fields[0].id;
  ok(await actions.addTopicAction(fieldId, "Openings"));
  const reply = failure(await actions.answerAction(fieldId, "no-exam", 1, "e4 is a good move", "sure"));
  assert.equal(reply, "This exam changed in another tab. Reload the page.");

  const cancelled = ok(await actions.cancelExamAction(fieldId));
  assert.equal(cancelled.fields[0].exam, null);
  assert.equal(cancelled.fields[0].last, null);
});

test("disputing an exam that does not exist changes nothing", async () => {
  signedInAs = "mastery-dispute";
  const fieldId = ok(await actions.addFieldAction("Law")).fields[0].id;
  const doc = ok(await actions.disputeAction(fieldId, "no-such-exam"));
  assert.equal(doc.fields[0].last, null);
  assert.equal(doc.fields[0].topics.length, 0);
});
