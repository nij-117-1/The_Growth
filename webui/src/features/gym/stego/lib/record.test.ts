import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFindDrill, explainClean, kindOf } from "./drill";
import { addSet, inSetScope, MAX_SETS, scoreSet, setTotals, StegoSetSchema, tallySets, type StoredSet } from "./record";
import { clueCounts, inspectLine, padLines, splitTrailing, whitespaceLinesNeeded, hideWhitespace, revealWhitespace } from "./stego";

const set = (id: string, masterSubjectId: string | null = "a"): StoredSet => ({
  id,
  at: "2026-12-30T00:00:00.000Z",
  kinds: scoreSet([{ kind: "whitespace", right: false }, { kind: "clean", right: true }]),
  masterSubjectId,
});
const inA = (item: StoredSet) => inSetScope(item, { activeId: "a", legacyId: "a" });

test("a score counts right and total per kind", () => {
  const made = set("1");
  assert.deepEqual(setTotals(made), { right: 1, total: 2 });
  assert.equal(StegoSetSchema.safeParse(made).success, true);
  assert.equal(StegoSetSchema.safeParse({ ...made, kinds: { ...made.kinds, clean: { right: 3, total: 1 } } }).success, false);
});

test("the tally names the kind missed most, or none", () => {
  assert.equal(tallySets([set("1")]).weakest, "whitespace");
  assert.equal(tallySets([]).weakest, null);
});

test("adding keeps one copy, caps this subject and leaves other subjects alone", () => {
  let all: StoredSet[] = [set("other", "b")];
  for (let i = 0; i <= MAX_SETS; i++) all = addSet(all, set(String(i)), inA);
  all = addSet(all, set(String(MAX_SETS)), inA);
  assert.equal(all.filter(inA).length, MAX_SETS);
  assert.equal(all.some((item) => item.id === "other"), true);
  assert.equal(all[0].id, String(MAX_SETS));
});

test("every drill answer has a kind that matches the item", () => {
  for (const answer of buildFindDrill(8)) assert.equal(kindOf(answer) !== "clean", answer.item.hidden);
});

test("clean messages get a reason that fits them", () => {
  assert.match(explainClean("👨\u200D👩"), /joiners/);
  assert.match(explainClean("one \ntwo"), /sloppy/);
  assert.match(explainClean("plain"), /ordinary/);
});

test("inspection separates invisible characters and trailing spaces", () => {
  assert.deepEqual(inspectLine("a\u200Bb"), [
    { text: "a", invisible: false },
    { text: "0", invisible: true },
    { text: "b", invisible: false },
  ]);
  assert.deepEqual(splitTrailing("end \t"), { body: "end", trailing: " \t" });
  assert.deepEqual(clueCounts("a\u2060 \nb"), { invisible: 1, paddedLines: 1, lines: 2 });
});

test("padding gives whitespace exactly the lines it needs", () => {
  const cover = padLines("Hello", whitespaceLinesNeeded("HELLO"));
  assert.equal(cover.split("\n").length, 24);
  assert.equal(revealWhitespace(hideWhitespace(cover, "HELLO")), "HELLO");
});
