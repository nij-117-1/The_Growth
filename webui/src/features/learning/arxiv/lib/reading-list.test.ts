/** Run with: node -e "require('jiti')(process.cwd())('./src/features/learning/arxiv/lib/reading-list.test.ts')" from webui/ */
import { test } from "node:test";
import assert from "node:assert/strict";
import { chatInScope, toReadingList } from "./reading-list";
import type { PaperChat } from "../types";

function chat(overrides: Partial<PaperChat> & { questions?: string[] }): PaperChat {
  const { questions = [], ...rest } = overrides;
  const messages = questions.flatMap((q) => [
    { role: "user" as const, content: q },
    { role: "assistant" as const, content: "answer" },
  ]);
  return {
    owner: "u",
    paper_id: "1706.03762",
    paper_title: "Attention Is All You Need",
    messages,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...rest,
  };
}

test("untagged chats belong to the oldest subject", () => {
  assert.equal(chatInScope(chat({}), { activeId: "a", legacyId: "a" }), true);
  assert.equal(chatInScope(chat({}), { activeId: "b", legacyId: "a" }), false);
});

test("tagged chats belong only to their own subject", () => {
  assert.equal(chatInScope(chat({ masterSubjectId: "b" }), { activeId: "b", legacyId: "a" }), true);
  assert.equal(chatInScope(chat({ masterSubjectId: "b" }), { activeId: "a", legacyId: "a" }), false);
});

test("with no subject active, only untagged chats show", () => {
  assert.equal(chatInScope(chat({}), { activeId: null, legacyId: null }), true);
  assert.equal(chatInScope(chat({ masterSubjectId: "a" }), { activeId: null, legacyId: null }), false);
});

test("chats with no questions are left out and the rest are newest first", () => {
  const scope = { activeId: null, legacyId: null };
  const items = toReadingList(
    [
      chat({ paper_id: "old", updatedAt: "2026-01-01T00:00:00.000Z", questions: ["first"] }),
      chat({ paper_id: "empty", updatedAt: "2026-03-01T00:00:00.000Z", questions: [] }),
      chat({ paper_id: "new", updatedAt: "2026-02-01T00:00:00.000Z", questions: ["a", "b"] }),
    ],
    scope,
  );
  assert.deepEqual(
    items.map((item) => [item.paper_id, item.questions]),
    [
      ["new", 2],
      ["old", 1],
    ],
  );
});

test("the latest question is cut to 120 characters with an ellipsis", () => {
  const long = "x".repeat(200);
  const [item] = toReadingList([chat({ questions: ["short", long] })], { activeId: null, legacyId: null });
  assert.equal(item?.lastQuestion.length, 120);
  assert.ok(item?.lastQuestion.endsWith("…"));
});

test("the list is capped at eight papers", () => {
  const many = Array.from({ length: 12 }, (_, i) =>
    chat({ paper_id: `p${i}`, updatedAt: `2026-01-${String(i + 1).padStart(2, "0")}T00:00:00.000Z`, questions: ["q"] }),
  );
  assert.equal(toReadingList(many, { activeId: null, legacyId: null }).length, 8);
});
