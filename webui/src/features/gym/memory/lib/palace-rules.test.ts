import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_PALACES, normalizePalaces, type Palace } from "./palace";
import { ACTIVITIES } from "./exercises";
import { describeStanding, standings } from "./levels";

const good = (id: string): Palace => ({ id, name: "My flat", places: ["Front door", "Sofa", "Bed"] });

test("stored palaces that are valid are kept as they are", () => {
  assert.deepEqual(normalizePalaces([good("a")]), [good("a")]);
});

test("empty or missing storage gives an empty list, not an error", () => {
  assert.deepEqual(normalizePalaces(undefined), []);
  assert.deepEqual(normalizePalaces(null), []);
  assert.deepEqual(normalizePalaces([]), []);
  assert.deepEqual(normalizePalaces("not a list"), []);
});

test("damaged entries are dropped and the valid ones survive", () => {
  const stored = [
    null,
    "text",
    { id: 1, name: "No id number", places: ["a", "b", "c"] },
    { id: "b", name: "Too few", places: ["a", "b"] },
    { id: "c", name: "", places: ["a", "b", "c"] },
    { id: "d", name: "Bad places", places: "a,b,c" },
    good("e"),
  ];
  assert.deepEqual(normalizePalaces(stored), [good("e")]);
});

test("no more than the palace limit is read back", () => {
  const many = Array.from({ length: MAX_PALACES + 5 }, (_, i) => good(`p${i}`));
  assert.equal(normalizePalaces(many).length, MAX_PALACES);
});

test("with no rounds logged, every drill starts at level 1 with no last result", () => {
  const result = standings([]);
  for (const activity of ACTIVITIES) {
    assert.deepEqual(result[activity], { level: 1, last: null });
    assert.equal(describeStanding(result[activity]), "Level 1 · not tried yet");
  }
});
