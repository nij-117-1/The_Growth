import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLE_PALACE, lastLine, MAX_PALACES, MAX_PLACES, MIN_PLACES, normalizePalaces, palaceProblem, routeHint, sameRoute, type Palace } from "./palace";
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

test("the starter palace is a valid palace", () => {
  assert.equal(palaceProblem(EXAMPLE_PALACE.name, [...EXAMPLE_PALACE.places]), null);
});

test("the form hint says how many places are still needed, then that the route is ready", () => {
  assert.equal(routeHint([]), `Add at least ${MIN_PLACES} places, in the order you walk them.`);
  assert.equal(routeHint(["a"]), `1 so far. Add ${MIN_PLACES - 1} more to save.`);
  assert.equal(routeHint(["a", "b", "c"]), "3 places. Ready to save.");
  const tooMany = Array.from({ length: MAX_PLACES + 2 }, (_, i) => `p${i}`);
  assert.equal(routeHint(tooMany), `${MAX_PLACES + 2} places. Remove 2 to save.`);
});

test("the last walk line says what was right, or that there was none", () => {
  assert.equal(lastLine(undefined), "Not walked yet");
  assert.equal(lastLine({ correct: 4, total: 5 }), "Last walk: 4 of 5 in the right place");
});

test("a route is the same only when the stops match in order", () => {
  assert.equal(sameRoute(["a", "b"], ["a", "b"]), true);
  assert.equal(sameRoute(["a", "b"], ["b", "a"]), false);
  assert.equal(sameRoute(["a", "b"], ["a"]), false);
});

test("a stored last walk is kept when it is valid, and dropped when it is not, without losing the palace", () => {
  const base = { id: "a", name: "My flat", places: ["Door", "Sofa", "Bed"] };
  assert.deepEqual(normalizePalaces([{ ...base, last: { correct: 2, total: 3 } }]), [{ ...base, last: { correct: 2, total: 3 } }]);
  for (const last of [{ correct: 4, total: 3 }, { correct: -1, total: 3 }, { correct: 1.5, total: 3 }, { correct: 1, total: 0 }, "x", null]) {
    assert.deepEqual(normalizePalaces([{ ...base, last }]), [base]);
  }
});
