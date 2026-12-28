import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { newSeed, pageOf, shuffleBySeed } from "./shuffle";

const list = Array.from({ length: 30 }, (_, index) => `app-${index}`);

describe("shuffleBySeed", () => {
  it("keeps every item exactly once", () => {
    const shuffled = shuffleBySeed(list, 42);
    assert.equal(shuffled.length, list.length);
    assert.deepEqual([...shuffled].sort(), [...list].sort());
  });

  it("gives the same order for the same seed", () => {
    assert.deepEqual(shuffleBySeed(list, 7), shuffleBySeed(list, 7));
  });

  it("gives a different order for a different seed", () => {
    assert.notDeepEqual(shuffleBySeed(list, 7), shuffleBySeed(list, 8));
  });

  it("does not change the input", () => {
    const copy = [...list];
    shuffleBySeed(list, 3);
    assert.deepEqual(list, copy);
  });

  it("handles an empty list", () => {
    assert.deepEqual(shuffleBySeed([], 1), []);
  });

  it("gives a seed that is a positive integer", () => {
    for (let i = 0; i < 50; i++) {
      const seed = newSeed();
      assert.ok(Number.isInteger(seed) && seed >= 1);
    }
  });
});

describe("pageOf", () => {
  it("returns the first page with its range", () => {
    const page = pageOf(list, 1, 12);
    assert.equal(page.pages, 3);
    assert.equal(page.current, 1);
    assert.equal(page.items.length, 12);
    assert.deepEqual([page.from, page.to], [1, 12]);
  });

  it("returns a short last page", () => {
    const page = pageOf(list, 3, 12);
    assert.equal(page.items.length, 6);
    assert.deepEqual([page.from, page.to], [25, 30]);
  });

  it("clamps a page number that is too large or too small", () => {
    assert.equal(pageOf(list, 99, 12).current, 3);
    assert.equal(pageOf(list, 0, 12).current, 1);
  });

  it("handles an empty list", () => {
    const page = pageOf([], 1, 12);
    assert.equal(page.pages, 1);
    assert.deepEqual([page.from, page.to], [0, 0]);
    assert.deepEqual(page.items, []);
  });
});
