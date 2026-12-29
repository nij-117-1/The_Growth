import { test } from "node:test";
import assert from "node:assert/strict";
import { fillBlank, isExactAnswer, plain } from "./text";

test("plain removes bold, code and heading marks but keeps the words", () => {
  const cases: [string, string][] = [
    ["**Hola** amigo", "Hola amigo"],
    ["use `ser` here", "use ser here"],
    ["## Title\nbody", "Title\nbody"],
    ["   plain text   ", "plain text"],
    ["keep ____ blank", "keep ____ blank"],
    ["", ""],
  ];
  for (const [input, expected] of cases) assert.equal(plain(input), expected, input);
});

test("isExactAnswer ignores case, spacing, curly apostrophes and outer punctuation", () => {
  const cases: [string, string, boolean][] = [
    ["Bonjour", "bonjour", true],
    ["  bon   jour ", "bon jour", true],
    ["l’eau", "l'eau", true],
    ["Salut!", "salut", true],
    ["café", "cafe", false],
    ["eat", "drink", false],
    ["", "", false],
    ["anything", "  ", false],
  ];
  for (const [answer, correct, expected] of cases) {
    assert.equal(isExactAnswer(answer, correct), expected, `${answer} vs ${correct}`);
  }
});

test("fillBlank puts the word in the first blank only", () => {
  assert.equal(fillBlank("I ____ tea", "drink"), "I drink tea");
  assert.equal(fillBlank("____ and ____", "X"), "X and ____");
  assert.equal(fillBlank("no blank here", "X"), "no blank here");
  assert.equal(fillBlank("cost ____", "$1 & $&"), "cost $1 & $&");
});
