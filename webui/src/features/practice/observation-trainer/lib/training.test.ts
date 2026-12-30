import { test } from "node:test";
import assert from "node:assert/strict";
import type { TrainResponse } from "../types";
import { addLensLine, addRound, blindSpots, observationsFrom, QUICK_ASKS, readNotes, recentHistory, tallySecondLook } from "./training";

const result = (score: number, categories: string[]) =>
  ({
    evaluation: { score },
    hidden_details: { missed_items: categories.map((category) => ({ category })) },
  }) as unknown as TrainResponse;

test("readNotes counts written lines and covered lenses", () => {
  assert.deepEqual(readNotes(""), { notes: 0, covered: [] });
  assert.deepEqual(readNotes("A shop.\nPeople: \nThings: a red box\nand a green one\n\nloose note"), {
    notes: 4,
    covered: ["Things"],
  });
  assert.deepEqual(readNotes("words and signs: BREAD").covered, ["Words and signs"]);
});

test("addLensLine appends a line, or returns to an empty one", () => {
  assert.deepEqual(addLensLine("", "People"), { text: "People: ", cursor: 8 });
  assert.equal(addLensLine("A shop.\n", "Things").text, "A shop.\nThings: ");
  assert.deepEqual(addLensLine("People: \nThings: box", "People"), { text: "People: \nThings: box", cursor: 8 });
});

test("addRound keeps history, and a re-score replaces the last round", () => {
  const first = addRound(null, result(4, ["Text", "text "]));
  assert.deepEqual(first.history, [4]);
  assert.deepEqual(first.missed_rounds, [["text"]]);
  const second = addRound(first, result(6, ["light"]));
  assert.deepEqual(second.history, [4, 6]);
  assert.deepEqual(addRound(second, result(7, []), { rescore: true }).history, [4, 7]);
  const again = addRound(second, result(8, ["text"]), { samePicture: true });
  assert.deepEqual(again.history, [4, 6, 8]);
  assert.deepEqual(again.missed_rounds, [["text"], ["text"]]);
  // A result saved before rounds were recorded still counts.
  assert.deepEqual(addRound(result(5, ["text"]), result(6, ["text"])).missed_rounds, [["text"], ["text"]]);
});

test("blindSpots lists kinds missed in two or more rounds", () => {
  assert.deepEqual(blindSpots([["text", "light"], ["text"], ["light"], ["text", "spatial"]]), [
    { category: "text", rounds: 3 },
    { category: "light", rounds: 2 },
  ]);
  assert.deepEqual(blindSpots([["text"]]), []);
});

test("tallySecondLook ignores marks outside the list", () => {
  assert.deepEqual(tallySecondLook({ "0": "seen", "1": "not_seen", "9": "seen" }, 3), { checked: 2, seen: 1 });
  assert.deepEqual(tallySecondLook(undefined, 3), { checked: 0, seen: 0 });
});

test("coach quick asks are not scored, and history is trimmed to the request limits", () => {
  const messages = [
    { role: "coach" as const, text: "Hi" },
    { role: "user" as const, text: "A red box" },
    { role: "user" as const, text: QUICK_ASKS[0].text },
  ];
  assert.deepEqual(observationsFrom(messages), ["A red box"]);
  const long = Array.from({ length: 70 }, () => ({ role: "coach" as const, text: "x".repeat(6000) }));
  assert.equal(recentHistory(long).length, 40);
  assert.equal(recentHistory(long)[0].text.length, 5000);
});
