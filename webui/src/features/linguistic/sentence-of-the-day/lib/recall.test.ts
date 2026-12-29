import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRecall } from "./recall";

const SENTENCE = "Me estás tomando el pelo.";

test("happy path: an exact recall is marked exact with every word matched", () => {
  const result = checkRecall(SENTENCE, "me estás tomando el pelo");
  assert.equal(result.exact, true);
  assert.equal(result.matched, 5);
  assert.equal(result.total, 5);
  assert.ok(result.words.every((word) => word.matched));
});

test("punctuation and capital letters are ignored", () => {
  assert.equal(checkRecall(SENTENCE, "ME ESTÁS TOMANDO EL PELO!!").exact, true);
  assert.equal(checkRecall(SENTENCE, "Me estás, tomando: el pelo").exact, true);
});

test("accents count as part of the spelling", () => {
  const result = checkRecall("¿Dónde está el baño?", "donde esta el bano");
  assert.equal(result.exact, false);
  assert.equal(result.matched, 1, "only 'el' matches; the accented words do not");
});

test("one missing word does not mark the rest wrong", () => {
  const result = checkRecall(SENTENCE, "me estás el pelo");
  assert.equal(result.exact, false);
  assert.equal(result.matched, 4);
  assert.deepEqual(
    result.words.map((word) => word.matched),
    [true, true, false, true, true]
  );
});

test("an extra word makes the recall inexact but keeps the matches", () => {
  const result = checkRecall(SENTENCE, "me estás tomando mucho el pelo");
  assert.equal(result.exact, false);
  assert.equal(result.matched, 5);
  assert.equal(result.total, 5);
});

test("words out of order only match in order", () => {
  const result = checkRecall("uno dos tres", "tres dos uno");
  assert.equal(result.exact, false);
  assert.equal(result.matched, 1);
});

test("empty state: an empty attempt matches nothing", () => {
  const result = checkRecall(SENTENCE, "");
  assert.deepEqual(
    { matched: result.matched, exact: result.exact, total: result.total },
    { matched: 0, exact: false, total: 5 }
  );
  assert.ok(result.words.every((word) => !word.matched));
});

test("boundary: an empty original is never exact", () => {
  const result = checkRecall("   ", "");
  assert.equal(result.total, 0);
  assert.equal(result.exact, false);
});

test("languages without spaces are split into words (Japanese)", () => {
  const result = checkRecall("今日は暑いです", "今日は暑いです");
  assert.equal(result.exact, true);
  assert.ok(result.total >= 2);
});
