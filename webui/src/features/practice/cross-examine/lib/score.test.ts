/**
 * Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/cross-examine/lib/score.test.ts')"
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { countCracked, findResultText } from "./score";

test("result text keeps the format older sessions were saved with", () => {
  assert.equal(findResultText("cracked", "Fairly sure"), "cracked, fairly sure");
  assert.equal(findResultText("liar-only", "Sure"), "right liar, sure");
  assert.equal(findResultText("accused-honest", "Guessing"), "wrong person, guessing");
  assert.equal(findResultText("accused-mistaken", "Sure"), "wrong person, sure");
});

test("only cracked cases count as solved", () => {
  const past = [
    { result: "cracked, sure" },
    { result: "right liar, sure" },
    { result: "wrong person, guessing" },
    { result: "cracked, guessing" },
  ];
  assert.deepEqual(countCracked(past), { cracked: 2, total: 4 });
});

test("an empty record reads as zero of zero", () => {
  assert.deepEqual(countCracked([]), { cracked: 0, total: 0 });
});
