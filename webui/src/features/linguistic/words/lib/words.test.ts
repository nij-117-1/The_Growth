import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { addWords, answerWord, dueWords, readWords, wordKey } from "./words";
import { WORDS_MAX, type NewWord, type SavedWord } from "../types";

const now = new Date("2026-01-01T00:00:00Z");
let n = 0;
const id = () => `w${++n}`;
const hola = { language: "Spanish", text: "Hola", meaning: "Hello", source: "lesson" as const };

test("adds once per language and text, and keeps history", () => {
  const first = addWords([], [hola], now, id);
  const again = addWords(first, [{ ...hola, text: " hola " }], now, id);
  assert.equal(again.length, 1);
  assert.equal(again[0].id, first[0].id);
});

test("a correct answer moves a word later, a miss brings it back", () => {
  const words = addWords([], [hola], now, id);
  const right = answerWord(words, words[0].id, true, now);
  assert.equal(right[0].box, 1);
  assert.equal(dueWords(right, "spanish", now).length, 0);
  const wrong = answerWord(right, words[0].id, false, now);
  assert.equal(wrong[0].box, 0);
  assert.equal(dueWords(wrong, "Spanish", now).length, 1);
});

test("damaged entries are dropped", () => {
  assert.equal(readWords([null, { id: "x" }]).length, 0);
  assert.equal(readWords("nope").length, 0);
});

const DAY = 86_400_000;
const hoursLater = (hours: number) => new Date(now.getTime() + hours * 3_600_000);

function saved(overrides: Partial<SavedWord> = {}): SavedWord {
  const [base] = addWords([], [hola], now, () => "base");
  return { ...base, ...overrides };
}

describe("wordKey", () => {
  const same: Array<[string, string, string, string]> = [
    ["same", "Spanish", "Hola", "spanish::hola"],
    ["case and outer spaces", "  spanish ", " HOLA  ", "spanish::hola"],
    ["inner spaces collapse", "Spanish", "buenos   días", "spanish::buenos días"],
  ];
  for (const [label, language, text, expected] of same) {
    test(`normalises ${label}`, () => {
      assert.equal(wordKey(language, text), expected);
    });
  }

  test("composed and decomposed accents give the same key", () => {
    assert.equal(wordKey("French", "caf\u00e9"), wordKey("French", "cafe\u0301"));
  });

  test("different languages with the same text are different words", () => {
    assert.notEqual(wordKey("Spanish", "Hola"), wordKey("Portuguese", "Hola"));
  });
});

test("readWords keeps valid entries and drops ones that break the schema", () => {
  const good = saved();
  const result = readWords([
    good,
    { ...good, id: "neg", box: -1 },
    { ...good, id: "src", source: "not-a-source" },
    { ...good, id: "nolang", language: "" },
    null,
    "text",
  ]);
  assert.deepEqual(result.map((word) => word.id), ["base"]);
});

test("readWords turns a damaged lesson into no lesson but keeps the word", () => {
  const result = readWords([{ ...saved(), lesson: { broken: true } }]);
  assert.equal(result.length, 1);
  assert.equal(result[0].lesson, undefined);
});

test("readWords treats null, undefined and objects as empty", () => {
  for (const raw of [null, undefined, {}, 42]) assert.deepEqual(readWords(raw), []);
});

test("addWords puts new words first and keeps existing order after them", () => {
  const existing = saved({ id: "old", text: "Adiós", meaning: "Goodbye" });
  const result = addWords([existing], [{ ...hola, text: "Gracias", meaning: "Thanks" }], now, () => "new");
  assert.deepEqual(result.map((word) => word.id), ["new", "old"]);
});

test("addWords starts a new word due now with no history", () => {
  const [word] = addWords([], [hola], now, () => "fresh");
  assert.equal(word.box, 0);
  assert.equal(word.dueAt, now.toISOString());
  assert.equal(word.createdAt, now.toISOString());
  assert.equal(word.timesAsked, 0);
  assert.equal(word.timesCorrect, 0);
  assert.equal(word.lastAskedAt, null);
});

test("addWords skips invalid incoming words and keeps the valid ones", () => {
  const incoming = [
    { ...hola, text: "" },
    { ...hola, meaning: "   " },
    { ...hola, source: "nowhere" as NewWord["source"] },
    { ...hola, text: "Adiós", meaning: "Goodbye" },
  ];
  const result = addWords([], incoming, now, () => "x");
  assert.deepEqual(result.map((word) => word.text), ["Adiós"]);
});

test("addWords does not add the same word twice in one batch", () => {
  const result = addWords([], [hola, { ...hola, text: "  HOLA " }], now, () => "x");
  assert.equal(result.length, 1);
});

test("addWords refuses to go over the limit and says why", () => {
  const full = Array.from({ length: WORDS_MAX }, (_, i) => saved({ id: `f${i}`, text: `word ${i}` }));
  assert.equal(addWords(full.slice(1), [{ ...hola, text: "one more" }], now, () => "y").length, WORDS_MAX);
  assert.throws(() => addWords(full, [{ ...hola, text: "one more" }], now, () => "z"), /up to 2000 words/);
});

test("answerWord moves a due word up a box and sets the next review a day later", () => {
  const [word] = addWords([], [hola], now, () => "w");
  const [after] = answerWord([word], "w", true, now);
  assert.equal(after.box, 1);
  assert.equal(Date.parse(after.dueAt) - now.getTime(), DAY);
  assert.equal(after.timesAsked, 1);
  assert.equal(after.timesCorrect, 1);
  assert.equal(after.lastAskedAt, now.toISOString());
});

test("answerWord caps the box at the top level", () => {
  const [after] = answerWord([saved({ box: 5 })], "base", true, now);
  assert.equal(after.box, 5);
});

test("answerWord sends a missed word back to box 0 and due again at once", () => {
  const [after] = answerWord([saved({ box: 4, timesCorrect: 3 })], "base", false, now);
  assert.equal(after.box, 0);
  assert.equal(after.timesCorrect, 3);
  assert.equal(after.timesAsked, 1);
  assert.equal(dueWords([after], "Spanish", now).length, 1);
});

test("answerWord on a word that is not due counts the answer but keeps the schedule", () => {
  const early = saved({ box: 2, dueAt: hoursLater(5).toISOString() });
  const [after] = answerWord([early], "base", true, now);
  assert.equal(after.box, 2);
  assert.equal(after.dueAt, early.dueAt);
  assert.equal(after.timesAsked, 1);
  assert.equal(after.timesCorrect, 1);
});

test("answerWord on a word that is not due and missed still resets it", () => {
  const early = saved({ box: 3, dueAt: hoursLater(5).toISOString() });
  const [after] = answerWord([early], "base", false, now);
  assert.equal(after.box, 0);
  assert.equal(dueWords([after], "Spanish", now).length, 1);
});

test("answerWord with an unknown id changes nothing", () => {
  const words = [saved()];
  assert.deepEqual(answerWord(words, "missing", true, now), words);
});

test("dueWords includes a word due exactly now and leaves out later ones", () => {
  const atNow = saved({ id: "a", dueAt: now.toISOString() });
  const later = saved({ id: "b", dueAt: hoursLater(1).toISOString() });
  assert.deepEqual(dueWords([later, atNow], "Spanish", now).map((word) => word.id), ["a"]);
});

test("dueWords lists the longest overdue first", () => {
  const words = [
    saved({ id: "recent", dueAt: hoursLater(-1).toISOString() }),
    saved({ id: "oldest", dueAt: hoursLater(-48).toISOString() }),
    saved({ id: "middle", dueAt: hoursLater(-10).toISOString() }),
  ];
  assert.deepEqual(dueWords(words, "Spanish", now).map((word) => word.id), ["oldest", "middle", "recent"]);
});

test("dueWords only returns the language asked for", () => {
  const words = [saved({ id: "es" }), saved({ id: "fr", language: "French" })];
  assert.deepEqual(dueWords(words, "  FRENCH ", now).map((word) => word.id), ["fr"]);
  assert.deepEqual(dueWords(words, "German", now), []);
  assert.deepEqual(dueWords([], "Spanish", now), []);
});
