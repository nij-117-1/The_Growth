import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addEntry,
  HISTORY_LIMIT,
  makeEntry,
  MAX_SPEECH_CHARS,
  newEntryId,
  normalizeHistory,
  validateSpeechText,
  type SpeechEntry,
} from "./history";

const entry = (id: string, text: string, voice = "Ava"): SpeechEntry => ({
  id,
  text,
  voice,
  createdAt: "2026-12-27T10:00:00.000Z",
});

test("happy path: makeEntry stamps the id and time from the given date", () => {
  const made = makeEntry({ text: "Hello there", voice: "Ava" }, new Date("2026-12-27T10:00:00.000Z"));
  assert.equal(made.text, "Hello there");
  assert.equal(made.voice, "Ava");
  assert.equal(made.createdAt, "2026-12-27T10:00:00.000Z");
  assert.match(made.id, /^[0-9a-z]+-[0-9a-z]{1,6}$/);
});

test("newEntryId: ids made at the same moment still differ", () => {
  const now = 1_800_000_000_000;
  assert.notEqual(newEntryId(now), newEntryId(now));
});

test("normalizeHistory: non-array input gives an empty history", () => {
  for (const value of [null, undefined, "text", 42, { id: "a" }]) {
    assert.deepEqual(normalizeHistory(value), []);
  }
});

test("normalizeHistory: items without a string id or text are dropped", () => {
  const value = [
    null,
    "not an object",
    { text: "no id" },
    { id: 7, text: "numeric id" },
    { id: "b", text: 12 },
    { id: "ok", text: "kept" },
  ];
  assert.deepEqual(normalizeHistory(value).map((item) => item.id), ["ok"]);
});

test("normalizeHistory: missing voice and time get safe defaults", () => {
  const [item] = normalizeHistory([{ id: "a", text: "Hi", voice: 5, createdAt: null }]);
  assert.equal(item.voice, "");
  assert.equal(item.createdAt, new Date(0).toISOString());
});

test("addEntry: the newest entry goes first", () => {
  const result = addEntry([entry("1", "old")], entry("2", "new"));
  assert.deepEqual(result.map((item) => item.id), ["2", "1"]);
});

test("addEntry: same text with the same voice moves to the top instead of repeating", () => {
  const entries = [entry("1", "first"), entry("2", "repeat")];
  const result = addEntry(entries, entry("3", "repeat"));
  assert.deepEqual(result.map((item) => item.id), ["3", "1"]);
});

test("addEntry: same text with another voice is kept as a separate entry", () => {
  const entries = [entry("1", "same text", "Ava")];
  const result = addEntry(entries, entry("2", "same text", "Ben"));
  assert.deepEqual(result.map((item) => item.id), ["2", "1"]);
});

test("addEntry: the history is capped at HISTORY_LIMIT, dropping the oldest", () => {
  let entries: SpeechEntry[] = [];
  for (let i = 0; i < HISTORY_LIMIT + 5; i += 1) {
    entries = addEntry(entries, entry(`id-${i}`, `text ${i}`));
  }
  assert.equal(entries.length, HISTORY_LIMIT);
  assert.equal(entries[0].id, `id-${HISTORY_LIMIT + 4}`);
  assert.equal(entries.at(-1)?.id, "id-5");
});

test("validateSpeechText: empty and whitespace-only text is refused", () => {
  for (const text of ["", "   ", "\n\t "]) {
    assert.equal(validateSpeechText(text), "Type some text to read aloud.");
  }
});

test("validateSpeechText: boundary, exactly the limit is allowed and one more is refused", () => {
  assert.equal(validateSpeechText("a".repeat(MAX_SPEECH_CHARS)), null);
  assert.equal(
    validateSpeechText("a".repeat(MAX_SPEECH_CHARS + 1)),
    `Keep the text under ${MAX_SPEECH_CHARS} characters.`,
  );
});

test("validateSpeechText: ordinary text passes", () => {
  assert.equal(validateSpeechText("Good morning, Priya."), null);
});
