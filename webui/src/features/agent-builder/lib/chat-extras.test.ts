// src/features/agent-builder/lib/chat-extras.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { cardToMarkdown, readCard } from "./cards";
import { cleanSettings, MAX_CONCEPT_REPLIES, replyKey, settingsSystemMessage, withConcepts } from "./chat-extras";
import { readTutorSession } from "./tutor-sessions";

const fields = [{ key: "topic", label: "Topic", maxLength: 5 }];

test("settings keep only declared fields, trimmed and cut", () => {
  assert.deepEqual(cleanSettings(fields, { topic: "  algebra  ", other: "x" }), { topic: "algeb" });
  assert.deepEqual(cleanSettings(fields, { topic: "   " }), {});
  assert.deepEqual(cleanSettings(fields, null), {});
  assert.equal(settingsSystemMessage(fields, {}), null);
  assert.match(settingsSystemMessage(fields, { topic: "DNS" }) ?? "", /Topic: DNS/);
});

test("concepts are capped, newest kept", () => {
  let all = {};
  for (let i = 0; i <= MAX_CONCEPT_REPLIES; i += 1) all = withConcepts(all, replyKey(`reply ${i}`), []);
  assert.equal(Object.keys(all).length, MAX_CONCEPT_REPLIES);
  assert.ok(!(replyKey("reply 0") in all));
  assert.notEqual(replyKey("ab"), replyKey("ba"));
});

test("a card needs fitting input", () => {
  const question = { question: "2+2?", options: ["3", "4"], answerIndex: 1, explanation: "Sum." };
  const quiz = readCard("show_quiz", { questions: [question] });
  assert.ok(quiz);
  assert.match(cardToMarkdown(quiz), /Answer: 4/);
  assert.equal(readCard("show_quiz", { questions: [{ ...question, answerIndex: 2 }] }), null);
  assert.equal(readCard("tasks_add", {}), null);
  assert.equal(readCard("show_table", { title: "t" }), null);
});

test("old tutor sessions are read in both shapes", () => {
  const base = { id: "a1", owner: "sam", master_topic: "DNS", createdAt: "2026-01-01T00:00:00Z" };
  const concept = { title: "Record", description: "A row." };
  const current = readTutorSession({ ...base, chat_history: [{ role: "user", content: "q" }, { role: "assistant", content: "a" }], breakdowns: [[concept]] });
  assert.deepEqual(current?.messages[1].concepts, [concept]);
  assert.equal(current?.title, "DNS");
  const oldest = readTutorSession({ ...base, chat_history: [{ role: "assistant", content: "a", breakdown: [concept] }] });
  assert.deepEqual(oldest?.messages[0].concepts, [concept]);
  assert.equal(readTutorSession({ ...base, id: "../x", chat_history: [] }), null);
  assert.equal(readTutorSession({ profiles: [] }), null);
});
