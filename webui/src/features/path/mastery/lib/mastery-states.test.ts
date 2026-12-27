import test from "node:test";
import assert from "node:assert/strict";
import type { Topic } from "../types";
import { examLevel, findQuote, normalizeDoc, pickTopic, sourcesText } from "./mastery";

const topic = (id: string, over: Partial<Topic> = {}): Topic => ({ id, title: id, level: 0, pendingDay: null, lastPassed: null, lastExamined: null, ...over });

test("empty state: no saved data gives an empty doc, and nothing to examine or quote", () => {
  assert.deepEqual(normalizeDoc(null), { activeId: "", fields: [] });
  assert.deepEqual(normalizeDoc(undefined), { activeId: "", fields: [] });
  assert.equal(pickTopic([], [], "2026-01-02"), null);
  assert.equal(findQuote([], "a sentence long enough to be checked"), null);
  assert.equal(sourcesText([], "any topic"), "");
});

test("happy path: a topic that is not due is examined at its next level", () => {
  assert.deepEqual(examLevel(topic("a"), "2026-01-02"), { level: 1, recheck: false });
  assert.deepEqual(examLevel(topic("a", { level: 2, lastPassed: "2026-01-01" }), "2026-01-05"), { level: 3, recheck: false });
});

test("happy path: stored fields keep their topics, sources and misses, and the active field is kept", () => {
  const doc = normalizeDoc({
    activeId: "f2",
    fields: [
      { id: "f1", name: "Law", topics: [topic("t")] },
      { id: "f2", name: "Cooking" },
    ],
  });
  assert.equal(doc.activeId, "f2");
  assert.equal(doc.fields[0].topics.length, 1);
  assert.deepEqual(doc.fields[1].sources, []);
  assert.deepEqual(doc.fields[1].misses, []);
  assert.equal(doc.fields[1].exam, null);
});

test("error path: damaged fields are dropped and a broken active id falls back to the first field", () => {
  const doc = normalizeDoc({
    activeId: "gone",
    fields: [{ name: "No id" }, { id: 7, name: "Bad id" }, { id: "ok", name: "Kept", topics: "not a list" }],
  });
  assert.deepEqual(doc.fields.map((field) => field.id), ["ok"]);
  assert.equal(doc.activeId, "ok");
  assert.deepEqual(doc.fields[0].topics, []);
});

test("error path: a quote that is too short or not in any source is not verified", () => {
  const sources = [{ id: "1", title: "Book", text: "Offer and acceptance must match in terms." }];
  assert.equal(findQuote(sources, "match"), null);
  assert.equal(findQuote(sources, "Consideration is always required in every contract."), null);
});
