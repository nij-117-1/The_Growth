import test from "node:test";
import assert from "node:assert/strict";
import { PEOPLE, TALK_LIMITS, talkSchema } from "../types";
import { talks } from "@/features/people/lib/store";
import type { SavedTalk } from "@/features/people/lib/model";

const you = (text: string) => ({ from: "you" as const, text });
const them = (text: string) => ({ from: "them" as const, text });
const valid = (overrides: Record<string, unknown> = {}) => ({
  who: "friend",
  situation: "My friend often cancels on me at the last minute.",
  messages: [you("Can we fix a plan that we both keep?")],
  ...overrides,
});
const accepts = (input: unknown) => talkSchema.safeParse(input).success;

test("the example for every person fits the situation box and passes validation", () => {
  for (const person of PEOPLE) {
    assert.equal(accepts(valid({ who: person.id, situation: person.example })), true, person.id);
    assert.ok(person.example.length <= TALK_LIMITS.situation, person.id);
  }
});

test("the situation is required, trimmed and capped", () => {
  const situation = (value: string) => accepts(valid({ situation: value }));
  assert.equal(situation(""), false, "empty");
  assert.equal(situation("   \n  "), false, "whitespace only");
  assert.equal(situation("a".repeat(TALK_LIMITS.situation)), true, "exactly at the cap");
  assert.equal(situation("a".repeat(TALK_LIMITS.situation + 1)), false, "one over the cap");
  assert.equal(situation(`  ${"a".repeat(TALK_LIMITS.situation)}  `), true, "padding is trimmed before the cap");
});

test("an unknown person is rejected", () => {
  for (const who of ["", "boss", "Friend", undefined]) {
    assert.equal(accepts(valid({ who })), false, String(who));
  }
});

test("the push option is optional and must be a boolean", () => {
  assert.equal(accepts(valid()), true, "missing");
  assert.equal(accepts(valid({ push: true })), true, "true");
  assert.equal(accepts(valid({ push: "yes" })), false, "string");
});

test("your message is capped at the message limit, their reply may be twice as long", () => {
  const longYou = "a".repeat(TALK_LIMITS.message + 1);
  assert.equal(accepts(valid({ messages: [you("a".repeat(TALK_LIMITS.message))] })), true, "your message at the cap");
  assert.equal(accepts(valid({ messages: [you(longYou)] })), false, "your message over the cap");
  assert.equal(accepts(valid({ messages: [you("Hi"), them("a".repeat(TALK_LIMITS.message * 2))] })), true, "their reply at 2x cap");
  assert.equal(accepts(valid({ messages: [you("Hi"), them("a".repeat(TALK_LIMITS.message * 2 + 1))] })), false, "their reply over 2x cap");
});

test("the conversation may hold up to the turn limit and no more", () => {
  const turns = (count: number) => Array.from({ length: count }, (_, i) => (i % 2 ? them("Hm") : you("Hi")));
  assert.equal(accepts(valid({ messages: turns(TALK_LIMITS.turns * 2 - 1) })), true, "last turn of the limit");
  assert.equal(accepts(valid({ messages: turns(TALK_LIMITS.turns * 2) })), true, "a full conversation ending with their reply");
  assert.equal(accepts(valid({ messages: turns(TALK_LIMITS.turns * 2 + 1) })), false, "one message past the limit");
});

test("a message with blank text is rejected", () => {
  assert.equal(accepts(valid({ messages: [you("   ")] })), false, "blank yours");
  assert.equal(accepts(valid({ messages: [you("Hi"), them("")] })), false, "blank theirs");
});

test("saved talks are stored per user and never shown to another user", async () => {
  const talk = (id: string): SavedTalk => ({
    id,
    who: "Friend",
    wentWell: "You named the problem.",
    tryInstead: "Ask a question.",
    sayThis: "Can we move it to Thursday?",
    habits: { asked: true, noBlame: true, named: false },
    createdDay: "2026-03-01",
  });
  const owner = "talk-owner-1";
  const other = "talk-other-1";
  await talks.update(owner, () => [talk("t1")]);
  assert.deepEqual((await talks.read(owner)).map((t) => t.id), ["t1"]);
  assert.deepEqual(await talks.read(other), []);
});
