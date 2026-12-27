import assert from "node:assert/strict";
import { test } from "node:test";
import { keptCount, MAX_MINUTES_SPENT, mergeKept, toMinutesSpent } from "./kept";

interface Item {
  kept: boolean;
  title: string;
}

const keyOf = (item: Item) => item.title.toLowerCase();

test("a new batch keeps ticked items and drops unticked ones", () => {
  const previous: Item[] = [
    { kept: true, title: "Build a filter" },
    { kept: false, title: "Old idea" },
  ];
  const generated: Item[] = [{ kept: false, title: "New idea" }];
  const merged = mergeKept(previous, generated, keyOf);
  assert.deepEqual(
    merged.map((item) => item.title),
    ["Build a filter", "New idea"],
  );
});

test("an empty previous result gives only the generated items, unticked", () => {
  const merged = mergeKept<Item>([], [{ kept: true, title: "Only" }], keyOf);
  assert.deepEqual(merged, [{ kept: false, title: "Only" }]);
});

test("a generated item with the same title as a kept one is skipped", () => {
  const previous: Item[] = [{ kept: true, title: "Build a filter" }];
  const generated: Item[] = [{ kept: false, title: "BUILD A FILTER" }];
  assert.equal(mergeKept(previous, generated, keyOf).length, 1);
});

test("keptCount counts only ticked items", () => {
  assert.equal(keptCount<Item>([]), 0);
  assert.equal(keptCount([{ kept: true, title: "a" }, { kept: false, title: "b" }]), 1);
});

test("toMinutesSpent accepts numbers and numeric text, rounded", () => {
  assert.equal(toMinutesSpent(25.4), 25);
  assert.equal(toMinutesSpent("12"), 12);
});

test("toMinutesSpent returns null for missing or non-numeric values (empty state)", () => {
  assert.equal(toMinutesSpent(undefined), null);
  assert.equal(toMinutesSpent(""), null);
  assert.equal(toMinutesSpent("abc"), null);
  assert.equal(toMinutesSpent(Number.NaN), null);
});

test("toMinutesSpent clamps to the allowed range", () => {
  assert.equal(toMinutesSpent(-5), 0);
  assert.equal(toMinutesSpent(999999), MAX_MINUTES_SPENT);
});
