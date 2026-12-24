// src/features/learning/one-percent/lib/diff.test.ts
/**
 * Plain-Node checks for the word diff. Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/one-percent/lib/diff.test.ts')"
 */
import assert from "node:assert/strict";
import { changeRatio, diffWords, MAX_DIFF_CELLS, tokenize } from "./diff";

function before(pieces: ReturnType<typeof diffWords>): string {
  return pieces.filter((p) => p.kind !== "added").map((p) => p.text).join("");
}
function after(pieces: ReturnType<typeof diffWords>): string {
  return pieces.filter((p) => p.kind !== "removed").map((p) => p.text).join("");
}

// Identical text is one kept piece.
{
  const pieces = diffWords("Practise daily.", "Practise daily.");
  assert.deepEqual(pieces, [{ kind: "same", text: "Practise daily." }]);
  assert.equal(changeRatio(pieces), 0);
}

// A one-word change keeps the rest and reconstructs both sides exactly.
{
  const pieces = diffWords("Run three days a week.", "Run four days a week.");
  assert.equal(before(pieces), "Run three days a week.");
  assert.equal(after(pieces), "Run four days a week.");
  assert.ok(pieces.some((p) => p.kind === "removed" && p.text === "three"));
  assert.ok(pieces.some((p) => p.kind === "added" && p.text === "four"));
}

// Empty sides.
{
  assert.deepEqual(diffWords("", ""), []);
  assert.equal(after(diffWords("", "New line")), "New line");
  assert.equal(before(diffWords("Old line", "")), "Old line");
}

// Whitespace and line breaks survive the round trip.
{
  const a = "Step one\n\n- Lift\n- Rest";
  const b = "Step one\n\n- Lift heavy\n- Rest\n- Sleep";
  const pieces = diffWords(a, b);
  assert.equal(before(pieces), a);
  assert.equal(after(pieces), b);
}

// A very large pair falls back to one removed and one added block, and still reconstructs.
{
  const words = (n: number, tag: string) => Array.from({ length: n }, (_, i) => `${tag}${i}`).join(" ");
  const a = words(1500, "a");
  const b = words(1500, "b");
  assert.ok((tokenize(a).length + 1) ** 2 > MAX_DIFF_CELLS);
  const pieces = diffWords(a, b);
  assert.equal(pieces.length, 2);
  assert.equal(before(pieces), a);
  assert.equal(after(pieces), b);
}

// The change ratio tells a small edit from a rewrite.
{
  const small = changeRatio(diffWords("Train every day for thirty minutes at the gym.", "Train every day for forty minutes at the gym."));
  const rewrite = changeRatio(diffWords("Lift weights on Monday.", "Read the textbook chapter tonight."));
  assert.ok(small < 0.3, `small edit ratio was ${small}`);
  assert.ok(rewrite > 0.6, `rewrite ratio was ${rewrite}`);
}

console.log("diff.test.ts: all checks passed");
