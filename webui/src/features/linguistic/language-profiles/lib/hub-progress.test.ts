import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { addWords, answerWord } from "../../words/lib/words";
import type { SavedWord } from "../../words/types";
import { hubProgress, KNOWN_BOX } from "./hub-progress";

const now = new Date("2026-01-01T00:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
let n = 0;
const id = () => `w${++n}`;
const word = (language: string, text: string): SavedWord[] =>
  addWords([], [{ language, text, meaning: "meaning", source: "lesson" }], now, id);

describe("hubProgress", () => {
  test("counts only words in the target language", () => {
    const words = [
      ...word("Spanish", "hola"),
      ...word("French", "bonjour"),
    ];
    assert.deepEqual(hubProgress(words, "spanish", now), { saved: 1, due: 1, known: 0 });
  });

  test("a new word is due at once", () => {
    const words = [...word("Spanish", "hola"), ...word("Spanish", "adios")];
    assert.equal(hubProgress(words, "Spanish", now).due, 2);
  });

  test("a word answered right is not due yet, and is known once it reaches the known box", () => {
    let words = word("Spanish", "hola");
    let at = now;
    // Answer each time the word is due, so every correct answer moves it up a box.
    for (let step = 0; step < KNOWN_BOX; step++) {
      words = answerWord(words, words[0].id, true, at);
      at = new Date(Date.parse(words[0].dueAt));
    }
    assert.deepEqual(hubProgress(words, "Spanish", now), { saved: 1, due: 0, known: 1 });
    assert.deepEqual(hubProgress(words, "Spanish", at), { saved: 1, due: 1, known: 1 });
  });

  test("no saved words gives zeros", () => {
    assert.deepEqual(hubProgress([], "Spanish", now), { saved: 0, due: 0, known: 0 });
  });
});
