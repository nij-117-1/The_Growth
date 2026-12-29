// src/features/learning/arxiv/lib/chat-store.test.ts
/** Run with: node /tmp/opencode/run-test.cjs src/features/learning/arxiv/lib/chat-store.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { appendTurn, clearChat, loadChat } from "./chat-store";

const SUBJECT_A: MasterSubjectScope = { activeId: "subject-a", legacyId: "subject-a" };
const SUBJECT_B: MasterSubjectScope = { activeId: "subject-b", legacyId: "subject-a" };
const PAPER = "1706.03762";
const TITLE = "Attention Is All You Need";

const turn = (question: string, answer: string) =>
  [
    { role: "user" as const, content: question },
    { role: "assistant" as const, content: answer },
  ] as [{ role: "user"; content: string }, { role: "assistant"; content: string }];

test("empty state: a paper with no saved chat loads as null", async () => {
  assert.equal(await loadChat("nadia-test", "9999.00001", SUBJECT_A), null);
});

test("happy path: the first turn creates the chat and it loads back", async () => {
  const saved = await appendTurn("ravi-test", PAPER, TITLE, turn("What is attention?", "A weighting of inputs."), SUBJECT_A);
  assert.equal(saved.owner, "ravi-test");
  assert.equal(saved.paper_id, PAPER);
  assert.equal(saved.paper_title, TITLE);
  assert.deepEqual(saved.messages.map((m) => m.role), ["user", "assistant"]);

  const loaded = await loadChat("ravi-test", PAPER, SUBJECT_A);
  assert.deepEqual(loaded?.messages, saved.messages);
});

test("a second turn appends, keeps createdAt, and updates updatedAt", async () => {
  const owner = "lena-test";
  const first = await appendTurn(owner, "2001.00001", TITLE, turn("Q1", "A1"), SUBJECT_A);
  await new Promise((resolve) => setImmediate(resolve));
  const second = await appendTurn(owner, "2001.00001", TITLE, turn("Q2", "A2"), SUBJECT_A);
  assert.equal(second.createdAt, first.createdAt);
  assert.ok(second.updatedAt >= first.updatedAt);
  assert.deepEqual(
    second.messages.map((m) => m.content),
    ["Q1", "A1", "Q2", "A2"],
  );
});

test("owner scoping: another user cannot read or write this chat", async () => {
  await appendTurn("owner-one-test", "2002.00002", TITLE, turn("secret question", "secret answer"), SUBJECT_A);

  assert.equal(await loadChat("owner-two-test", "2002.00002", SUBJECT_A), null);

  await appendTurn("owner-two-test", "2002.00002", TITLE, turn("other question", "other answer"), SUBJECT_A);
  const ownerOne = await loadChat("owner-one-test", "2002.00002", SUBJECT_A);
  assert.deepEqual(
    ownerOne?.messages.map((m) => m.content),
    ["secret question", "secret answer"],
  );
});

test("clearing one owner's chat does not clear another owner's chat on the same paper", async () => {
  await appendTurn("clear-a-test", "2003.00003", TITLE, turn("qa", "aa"), SUBJECT_A);
  await appendTurn("clear-b-test", "2003.00003", TITLE, turn("qb", "ab"), SUBJECT_A);
  await clearChat("clear-a-test", "2003.00003", SUBJECT_A);
  assert.equal(await loadChat("clear-a-test", "2003.00003", SUBJECT_A), null);
  assert.ok(await loadChat("clear-b-test", "2003.00003", SUBJECT_A));
});

test("master subjects: a chat saved under one subject is not shown under another", async () => {
  await appendTurn("subject-user-test", "2004.00004", TITLE, turn("in A", "reply A"), SUBJECT_A);
  assert.equal(await loadChat("subject-user-test", "2004.00004", SUBJECT_B), null);
  assert.ok(await loadChat("subject-user-test", "2004.00004", SUBJECT_A));
});

test("clearChat removes the chat, and clearing again is harmless", async () => {
  await appendTurn("clear-once-test", "2005.00005", TITLE, turn("q", "a"), SUBJECT_A);
  await clearChat("clear-once-test", "2005.00005", SUBJECT_A);
  assert.equal(await loadChat("clear-once-test", "2005.00005", SUBJECT_A), null);
  await assert.doesNotReject(clearChat("clear-once-test", "2005.00005", SUBJECT_A));
});

test("boundary: only the newest 200 messages are kept", async () => {
  const owner = "long-chat-test";
  let last;
  for (let i = 1; i <= 101; i += 1) {
    last = await appendTurn(owner, "2006.00006", TITLE, turn(`Q${i}`, `A${i}`), SUBJECT_A);
  }
  assert.ok(last);
  assert.equal(last.messages.length, 200);
  assert.equal(last.messages[0].content, "Q2");
  assert.equal(last.messages[199].content, "A101");
});
