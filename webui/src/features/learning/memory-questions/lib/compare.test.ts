/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/memory-questions/lib/compare.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { normaliseAnswer, suggestGrade } from "./compare";

test("ignores case, punctuation, articles, accents and Markdown", () => {
  assert.equal(suggestGrade("the Eiffel tower.", "**Eiffel Tower**"), "knew");
  assert.equal(suggestGrade("cafe", "Café"), "knew");
  assert.equal(suggestGrade("email", "e-mail"), "knew");
  assert.equal(suggestGrade("1000", "1,000"), "knew");
});

test("keeps differences that change the meaning", () => {
  assert.equal(suggestGrade("314", "3.14"), "missed");
  assert.equal(suggestGrade("5", "-5"), "missed");
  assert.equal(suggestGrade("C", "C++"), "missed");
  assert.equal(suggestGrade("C", "C#"), "missed");
  assert.equal(suggestGrade("vitamin", "Vitamin A"), "missed");
  assert.equal(suggestGrade("it is not Paris", "Paris"), "missed");
  assert.equal(suggestGrade("London", "Paris"), "missed");
  assert.equal(normaliseAnswer("Vitamin A"), "vitamin a");
});

test("tolerates a missing word only in long answers", () => {
  assert.equal(suggestGrade("plants turn light into chemical energy", "Plants turn light into stored chemical energy"), "knew");
  assert.equal(suggestGrade("New", "New York"), "missed");
});

test("gives no suggestion without a typed answer", () => {
  assert.equal(suggestGrade("", "Paris"), null);
  assert.equal(suggestGrade("  ?! ", "Paris"), null);
});
