// src/features/learning/motivation/lib/history.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import {
  MAX_UNSTARRED,
  addToHistory,
  clearHistory,
  parseHistory,
  summariseQuote,
  toggleStar,
  type HistoryEntry,
} from "./history";
import type { MotivationResponse } from "../types";

const schema = z.object({ text: z.string() });

function entry(id: string, starred = false): HistoryEntry<{ text: string }> {
  return { id, savedAt: "2026-01-01T00:00:00.000Z", starred, result: { text: id } };
}

test("happy path: parseHistory keeps valid entries and drops damaged ones (error path)", () => {
  const raw = [
    { id: "a", savedAt: "2026-01-01T00:00:00.000Z", starred: true, result: { text: "ok" } },
    { id: "b", savedAt: "2026-01-01T00:00:00.000Z", result: { wrong: 1 } }, // bad result
    { savedAt: "2026-01-01T00:00:00.000Z", result: { text: "no id" } }, // no id
    "not an object",
    null,
  ];
  const parsed = parseHistory(raw, schema);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, "a");
  assert.equal(parsed[0].starred, true);
});

test("empty state: a missing or non-array history reads as an empty list", () => {
  assert.deepEqual(parseHistory(undefined, schema), []);
  assert.deepEqual(parseHistory({ id: "x" }, schema), []);
  assert.deepEqual(parseHistory([], schema), []);
});

test("cap: the newest MAX_UNSTARRED unstarred entries are kept and favourites are never dropped", () => {
  const favourite = entry("fav", true);
  let list: HistoryEntry<{ text: string }>[] = [favourite];
  for (let i = 0; i < MAX_UNSTARRED + 5; i += 1) {
    list = addToHistory(list, entry(`n${i}`));
  }
  const unstarred = list.filter((item) => !item.starred);
  assert.equal(unstarred.length, MAX_UNSTARRED);
  assert.equal(unstarred[0].id, `n${MAX_UNSTARRED + 4}`, "newest first");
  assert.ok(list.some((item) => item.id === "fav"), "favourite survives the cap");
});

test("toggleStar flips only the matching entry", () => {
  const list = [entry("a"), entry("b")];
  const next = toggleStar(list, "b");
  assert.equal(next[0].starred, false);
  assert.equal(next[1].starred, true);
});

test("clearHistory: 'unstarred' keeps favourites, 'all' empties the list", () => {
  const list = [entry("a"), entry("b", true)];
  assert.deepEqual(clearHistory(list, "unstarred").map((item) => item.id), ["b"]);
  assert.deepEqual(clearHistory(list, "all"), []);
});

test("summariseQuote falls back to the insight, then to a fixed label, when the quote is blank", () => {
  const base: MotivationResponse = { quote: "  ", author_persona: "", actionable_insight: "Take one step" };
  assert.equal(summariseQuote(base), "Take one step");
  assert.equal(summariseQuote({ ...base, actionable_insight: " " }), "Motivational quote");
  assert.equal(summariseQuote({ ...base, quote: "Keep going" }), "“Keep going”");
});
