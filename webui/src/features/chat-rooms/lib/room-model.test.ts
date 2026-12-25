import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LIMITS,
  contextMessages,
  mentionedIds,
  needsSummary,
  parseRouterChoice,
  pendingMention,
  pickRandomSpeaker,
  roomDraftProblem,
  speakerTurns,
  type RoomDraft,
  type RoomMessage,
} from "./room-model";

const people = [
  { id: "a", name: "Sceptic" },
  { id: "b", name: "Sceptical" },
  { id: "c", name: "Teacher" },
];

function msg(speakerId: string, text: string, mentions: string[] = [], name = speakerId): RoomMessage {
  return { id: `${speakerId}-${text}`, speakerId, speakerName: name, text, mentions, createdAt: "2026-01-01T00:00:00.000Z" };
}

const draft: RoomDraft = {
  title: "Launch plan",
  topic: "Should we launch in March?",
  mode: "router",
  turnLimit: 3,
  user: { name: "Pankaj", avatar: "🙂", profile: "", task: "" },
  participants: [{ id: "a", task: "" }],
};

test("mentions match whole names, longest first, in order of appearance", () => {
  assert.deepEqual(mentionedIds("@Sceptical what do you think, @Sceptic?", people), ["b", "a"]);
  assert.deepEqual(mentionedIds("@sceptic please", people), ["a"]);
  assert.deepEqual(mentionedIds("no names here", people), []);
  assert.deepEqual(mentionedIds("@Sceptic and @Sceptic again", people), ["a"]);
});

test("a pending mention is answered once, and only the newest user message counts", () => {
  const first = [msg("user", "@Teacher explain", ["c"], "Pankaj")];
  assert.equal(pendingMention(first), "c");
  assert.equal(pendingMention([...first, msg("c", "Here it is")]), null);
  const newer = [...first, msg("c", "Here it is"), msg("user", "@Sceptic now", ["a"], "Pankaj")];
  assert.equal(pendingMention(newer), "a");
  assert.equal(pendingMention([msg("a", "no user yet")]), null);
});

test("random speaker avoids the last speaker when there is a choice", () => {
  const picks = new Set<string | null>();
  for (let i = 0; i < 50; i += 1) picks.add(pickRandomSpeaker(people, "a", () => i / 50));
  assert.equal(picks.has("a"), false);
  assert.equal(pickRandomSpeaker([{ id: "x" }], "x", () => 0), "x");
  assert.equal(pickRandomSpeaker([], null), null);
});

test("router answer must be a participant id or user", () => {
  assert.equal(parseRouterChoice(" c ", people), "c");
  assert.equal(parseRouterChoice('"b".', people), "b");
  assert.equal(parseRouterChoice("USER", people), "user");
  assert.equal(parseRouterChoice("someone else", people), null);
});

test("speaker sees its own lines as its own, and everyone else's with names", () => {
  const turns = speakerTurns(
    "a",
    [msg("user", "Go?", [], "Pankaj"), msg("a", "Wait."), msg("c", "Yes.", [], "Teacher")],
    draft.user,
  );
  assert.deepEqual(turns, [
    { role: "user", content: "Pankaj (the user): Go?" },
    { role: "assistant", content: "Wait." },
    { role: "user", content: "Teacher: Yes." },
  ]);
});

test("summaries start after enough older messages, and context is only the uncovered ones", () => {
  const batch = LIMITS.recentMessages + LIMITS.summaryBatch;
  assert.equal(needsSummary(batch - 1, 0), false);
  assert.equal(needsSummary(batch, 0), true);
  assert.equal(needsSummary(batch, 10), false);

  const many = Array.from({ length: 30 }, (_, i) => msg("a", `m${i}`));
  assert.equal(contextMessages(many, 0).length, 30);
  assert.equal(contextMessages(many, 18).length, 12);
});

test("draft validation gives the first problem in plain words", () => {
  assert.equal(roomDraftProblem(draft), null);
  assert.match(roomDraftProblem({ ...draft, title: "  " }) ?? "", /name/);
  assert.match(roomDraftProblem({ ...draft, turnLimit: 0 }) ?? "", /from 1 to 8/);
  assert.match(roomDraftProblem({ ...draft, participants: [] }) ?? "", /at least one/);
  assert.match(
    roomDraftProblem({ ...draft, participants: Array.from({ length: 7 }, (_, i) => ({ id: `p${i}`, task: "" })) }) ?? "",
    /up to 6/,
  );
  assert.match(roomDraftProblem({ ...draft, participants: [{ id: "a", task: "" }, { id: "a", task: "" }] }) ?? "", /once/);
});
