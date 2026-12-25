import assert from "node:assert/strict";
import test from "node:test";
import { buildRound, fromFixedSet, isRightReading } from "./drill";
import { FIXED_SETS, fixedSetsFor } from "./fixed-sets";

const set = (id: string) => fromFixedSet(FIXED_SETS.find((item) => item.id === id)!);
const items = (id: string) => set(id).groups.flatMap((group) => group.items);

test("fixed sets are complete and unique", () => {
  for (const [id, size] of [["hiragana", 46], ["katakana", 46], ["hangul", 24], ["cyrillic", 33]] as const) {
    const all = items(id);
    assert.equal(all.length, size, id);
    assert.equal(new Set(all.map((item) => item.char)).size, size, id);
    assert.equal(new Set(all.map((item) => item.reading)).size, size, id);
    for (const item of all) assert.ok(item.reading && item.say, item.char);
    for (const [a, b] of FIXED_SETS.find((entry) => entry.id === id)!.pairs) {
      assert.ok(all.some((item) => item.char === a) && all.some((item) => item.char === b), a + b);
    }
  }
  assert.deepEqual(fixedSetsFor("Japanese").map((entry) => entry.id), ["hiragana", "katakana"]);
  assert.equal(fixedSetsFor("French").length, 0);
});

test("questions hold the answer and never two equal sounds", () => {
  const all = items("hiragana");
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let run = 0; run < 30; run++) {
    for (const { item, options } of buildRound(all, all, "hear", false, random)) {
      assert.equal(options.length, 4);
      assert.ok(options.includes(item));
      assert.equal(new Set(options.map((option) => option.sound)).size, 4);
    }
  }
});

test("signs with no sound are not asked by ear", () => {
  const all = items("cyrillic");
  const signs = all.filter((item) => !item.audible);
  assert.equal(signs.length, 2);
  assert.equal(buildRound(signs, all, "hear", false, Math.random).length, 0);
});

test("typed readings accept other romanizations", () => {
  const shi = items("hiragana").find((item) => item.char === "し")!;
  assert.ok(isRightReading(shi, " SHI "));
  assert.ok(isRightReading(shi, "si"));
  assert.ok(!isRightReading(shi, "chi"));
  assert.ok(!isRightReading(shi, ""));
});
