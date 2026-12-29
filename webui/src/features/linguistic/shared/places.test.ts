import { test } from "node:test";
import assert from "node:assert/strict";
import { PLACES, findPlace } from "./places";

test("every place has a unique id, a title and a can-do line", () => {
  assert.equal(PLACES.length, 12);
  assert.equal(new Set(PLACES.map((place) => place.id)).size, PLACES.length);
  for (const place of PLACES) {
    assert.notEqual(place.title.trim(), "");
    assert.notEqual(place.canDo.trim(), "");
  }
});

test("findPlace returns the place for each known id", () => {
  for (const place of PLACES) assert.equal(findPlace(place.id), place);
});

test("findPlace rejects unknown, empty and differently cased ids", () => {
  const invalid = ["", "unknown", "Cafe", "CAFE", " cafe", "constructor", "__proto__", "toString"];
  for (const id of invalid) assert.equal(findPlace(id), undefined, `id ${JSON.stringify(id)}`);
});
