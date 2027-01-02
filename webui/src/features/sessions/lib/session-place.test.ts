/**
 * Run from webui/:
 * node -e "require('jiti')(process.cwd())('./src/features/sessions/lib/session-place.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePlaceValue, placeKey, placeLabel, placeMatchesFilter, placeSubskillName, placeValue, type PlaceOption } from "./session-place";

const options: PlaceOption[] = [
  { skillId: "py", name: "Python", subskills: [{ id: "dec", name: "Decorators", archived: false }, { id: "old", name: "Old", archived: true }] },
];

test("a session with no place is General, and its key is fixed", () => {
  assert.equal(placeLabel(null, options), "General");
  assert.equal(placeKey(null), "general");
  assert.equal(placeValue(null), "general");
});

test("labels show the skill and the subskill; a removed skill says so", () => {
  assert.equal(placeLabel({ skillId: "py", subskillId: null }, options), "Python");
  assert.equal(placeLabel({ skillId: "py", subskillId: "dec" }, options), "Python · Decorators");
  assert.equal(placeLabel({ skillId: "gone", subskillId: null }, options), "Removed skill");
});

test("the subskill name is the default topic, and a whole skill has none", () => {
  assert.equal(placeSubskillName({ skillId: "py", subskillId: "dec" }, options), "Decorators");
  assert.equal(placeSubskillName({ skillId: "py", subskillId: null }, options), "");
  assert.equal(placeSubskillName(null, options), "");
});

test("picker values round-trip, and anything else is refused", () => {
  for (const place of [null, { skillId: "py", subskillId: null }, { skillId: "py", subskillId: "dec" }]) {
    assert.deepEqual(parsePlaceValue(placeValue(place)), place);
  }
  assert.equal(parsePlaceValue("skill:"), undefined);
  assert.equal(parsePlaceValue("sub:py"), undefined);
  assert.equal(parsePlaceValue("nonsense"), undefined);
});

test("the filter shows all, General, a whole skill with its subskills, or one subskill", () => {
  const dec = { skillId: "py", subskillId: "dec" };
  const whole = { skillId: "py", subskillId: null };
  const other = { skillId: "thai", subskillId: null };
  assert.equal(placeMatchesFilter(dec, "all"), true);
  assert.equal(placeMatchesFilter(null, "general"), true);
  assert.equal(placeMatchesFilter(dec, "general"), false);
  // The skill filter keeps its subskills and its whole-skill sessions, but not other skills.
  assert.equal(placeMatchesFilter(dec, "skill:py"), true);
  assert.equal(placeMatchesFilter(whole, "skill:py"), true);
  assert.equal(placeMatchesFilter(other, "skill:py"), false);
  // The subskill filter is exact: the whole skill does not match it.
  assert.equal(placeMatchesFilter(dec, "sub:py:dec"), true);
  assert.equal(placeMatchesFilter(whole, "sub:py:dec"), false);
  assert.equal(placeMatchesFilter(null, "sub:py:dec"), false);
  assert.equal(placeMatchesFilter(dec, "nonsense"), false);
});

