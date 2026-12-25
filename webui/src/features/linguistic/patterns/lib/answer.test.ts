import { test } from "node:test";
import assert from "node:assert/strict";
import { matchesAnswer } from "./answer";

test("ignores punctuation, width, case and spaces in Japanese", () => {
  assert.ok(matchesAnswer("水を ください", ["水をください。"]));
  assert.ok(matchesAnswer("ｺｰﾋｰをください！", ["コーヒーをください"]));
});

test("accepts the romanized reading without macrons", () => {
  assert.ok(matchesAnswer("Kohi o kudasai", ["コーヒーをください"], "kōhī o kudasai."));
  assert.ok(!matchesAnswer("mizu o kudasai", ["コーヒーをください"], "kōhī o kudasai"));
});

test("keeps spaces and accents in Latin scripts", () => {
  assert.ok(matchesAnswer("Où est la gare", ["Où est la gare ?"]));
  assert.ok(!matchesAnswer("Ou est la gare", ["Où est la gare ?"]));
  assert.ok(!matchesAnswer("Oùest la gare", ["Où est la gare ?"]));
  assert.ok(!matchesAnswer("...", ["..."]));
});
