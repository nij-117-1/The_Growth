// src/features/learning/motivation/lib/history-labels.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import {
  MAX_UNSTARRED,
  addToHistory,
  parseHistory,
  summariseQuote,
  summariseReflection,
  type HistoryEntry,
} from "./history";
import type { MotivationResponse, ReflectionResponse } from "../types";

const schema = z.object({ text: z.string() });

function entry(id: string, starred = false): HistoryEntry<{ text: string }> {
  return { id, savedAt: "2026-01-01T00:00:00.000Z", starred, result: { text: id } };
}

test("summariseReflection: the first prompt is the label", () => {
  const result: ReflectionResponse = {
    prompts: ["  What is one thing  you can finish today?\n", "Second", "Third"],
    perspective_shift: "What if rest counts as progress?",
  };
  assert.equal(summariseReflection(result), "What is one thing you can finish today?");
});

test("summariseReflection: a blank first prompt falls back to the perspective shift, then a fixed label", () => {
  const withShift: ReflectionResponse = { prompts: ["   "], perspective_shift: "What if rest counts?" };
  assert.equal(summariseReflection(withShift), "What if rest counts?");

  const empty: ReflectionResponse = { prompts: [], perspective_shift: "  " };
  assert.equal(summariseReflection(empty), "Reflection prompts");
});

test("labels: whitespace runs collapse to one space", () => {
  const quote: MotivationResponse = { quote: "Keep\n\n   going\tnow", author_persona: "", actionable_insight: "" };
  assert.equal(summariseQuote(quote), "“Keep going now”");
});

test("labels: text of exactly 90 characters is kept whole, 91 is cut to 89 plus an ellipsis (boundary)", () => {
  const exact = "a".repeat(90);
  const over = "b".repeat(91);
  const reflectExact: ReflectionResponse = { prompts: [exact], perspective_shift: "" };
  const reflectOver: ReflectionResponse = { prompts: [over], perspective_shift: "" };

  assert.equal(summariseReflection(reflectExact), exact);
  const cut = summariseReflection(reflectOver);
  assert.equal(cut.length, 90);
  assert.equal(cut, `${"b".repeat(89)}…`);
});

test("parseHistory: a starred value that is not exactly true counts as unstarred", () => {
  const raw = [
    { id: "a", savedAt: "2026-01-01T00:00:00.000Z", starred: "yes", result: { text: "a" } },
    { id: "b", savedAt: "2026-01-01T00:00:00.000Z", result: { text: "b" } },
  ];
  const parsed = parseHistory(raw, schema);
  assert.deepEqual(parsed.map((item) => item.starred), [false, false]);
});

test("addToHistory: the new entry goes to the top", () => {
  const next = addToHistory([entry("old")], entry("new"));
  assert.deepEqual(next.map((item) => item.id), ["new", "old"]);
});

test("cap: favourites beyond the unstarred limit are all kept and do not use up the cap", () => {
  let list: HistoryEntry<{ text: string }>[] = [];
  for (let i = 0; i < 3; i += 1) list = addToHistory(list, entry(`fav${i}`, true));
  for (let i = 0; i < MAX_UNSTARRED; i += 1) list = addToHistory(list, entry(`n${i}`));
  assert.equal(list.filter((item) => item.starred).length, 3);
  assert.equal(list.filter((item) => !item.starred).length, MAX_UNSTARRED);
});
