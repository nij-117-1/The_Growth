import assert from "node:assert/strict";
import { test } from "node:test";
import { checkScene, readyScene } from "./cases";
import { CODE_KINDS, encrypt, hintFor, sameAnswer, shiftText, type CodeKind } from "./ciphers";
import { normalizeProgress, record } from "./progress";

const enc = (kind: CodeKind, plaintext: string, shift = 0) => encrypt({ kind, plaintext, shift });

test("each code encrypts a known message", () => {
  assert.equal(enc("reversed", "GO NOW"), "WON OG");
  assert.equal(enc("caesar", "ZOO", 3), "CRR");
  assert.equal(enc("atbash", "ABZ"), "ZYA");
  assert.equal(enc("numbers", "AB Z"), "1-2 / 26");
  assert.equal(enc("morse", "SOS A"), "... --- ... / .-");
  assert.equal(enc("polybius", "AJ Z"), "11 24 / 55");
  assert.equal(shiftText(enc("caesar", "HOLD IT", 7), -7), "HOLD IT");
});

test("first letters of the lines spell every letter", () => {
  const all = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  assert.equal(enc("first-letters", all).split("\n").map((line) => line[0]).join(""), all);
});

test("answers ignore case, spacing and punctuation", () => {
  assert.ok(sameAnswer("caesar", " hold, it! ", "HOLD IT"));
  assert.ok(sameAnswer("polybius", "join", "IOIN"));
  assert.ok(!sameAnswer("caesar", "join", "IOIN"));
  assert.ok(!sameAnswer("caesar", "", "HOLD"));
});

test("every ready-made case passes the case checks", () => {
  for (const kind of CODE_KINDS) {
    for (let i = 0; i < 5; i++) assert.ok(checkScene(kind, readyScene(kind, i)), `${kind} ${i}`);
  }
});

test("a case is rejected when the scene gives the message away or it is too long", () => {
  const base = { sender: "Desk", scene: "The harbor is quiet." };
  assert.equal(checkScene("first-letters", { ...base, message: "harbor" }), null);
  assert.equal(checkScene("first-letters", { ...base, message: "TWO WORDS" }), null);
  assert.equal(checkScene("caesar", { ...base, message: "MEET AT 9 TONIGHT" }), null);
  assert.equal(checkScene("caesar", { ...base, message: "leave  at noon." }), "LEAVE AT NOON");
});

test("the last hint gives only the start of the answer", () => {
  assert.equal(hintFor({ kind: "morse", plaintext: "HOLD IT", shift: 0 }, 2), "The answer starts with “HO”.");
});

test("a case counts once, and the level follows clean solves and misses", () => {
  const win = { id: "a", kind: "reversed" as const, level: 1 as const, identified: true, solved: true, hints: 0 };
  let progress = record(normalizeProgress({}), win);
  assert.equal(record(progress, win), progress);
  progress = record(progress, { ...win, id: "b" });
  assert.equal(progress.level, 2);
  progress = record(progress, { ...win, id: "c", level: 2, solved: false });
  assert.equal(progress.level, 1);
  assert.deepEqual(progress.kinds.reversed, { tried: 3, identified: 3, solved: 2 });
});
