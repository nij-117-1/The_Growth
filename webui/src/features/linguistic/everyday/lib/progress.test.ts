import { test } from "node:test";
import assert from "node:assert/strict";
import { practisedCount, nextPlace } from "./progress";

test("practisedCount counts only known places", () => {
  assert.equal(practisedCount([]), 0);
  assert.equal(practisedCount(["greetings", "cafe", "not-a-place"]), 2);
  assert.equal(practisedCount(["greetings", "greetings"]), 1);
});

test("the next stop is the first unpractised place in teaching order", () => {
  assert.equal(nextPlace([])?.id, "greetings");
  assert.equal(nextPlace(["greetings"])?.id, "home");
  assert.equal(nextPlace(["greetings", "home", "street"])?.id, "transport");
});

test("after a place, the next unpractised place in teaching order comes first", () => {
  assert.equal(nextPlace([], "cafe")?.id, "shop");
  // Earlier unpractised places wait until the list wraps round.
  assert.equal(nextPlace(["shop", "pharmacy"], "work")?.id, "bank");
  assert.equal(nextPlace([], "emergency")?.id, "greetings");
});

test("the place just finished is never suggested", () => {
  assert.equal(nextPlace(["greetings"], "greetings")?.id, "home");
  assert.equal(nextPlace([], "greetings")?.id, "home");
});

test("when all other places are practised, the next one in order is suggested", () => {
  const all = ["greetings", "home", "street", "transport", "cafe", "shop", "pharmacy", "work", "bank", "phone", "housing", "emergency"];
  assert.equal(nextPlace(all, "cafe")?.id, "shop");
  // Wraps to the start when the last place is finished.
  assert.equal(nextPlace(all, "emergency")?.id, "greetings");
});

test("an unknown current place does not break the order", () => {
  assert.equal(nextPlace([], "nowhere")?.id, "greetings");
});
