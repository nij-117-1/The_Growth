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

test("treats Thai text as unspaced and ignores blank input", () => {
  assert.ok(matchesAnswer("ขอ น้ำ", ["ขอน้ำ"]));
  assert.ok(!matchesAnswer("   ", ["ขอน้ำ"]));
  assert.ok(!matchesAnswer("", ["ขอน้ำ"]));
});

test("ignores apostrophes and case in Latin answers", () => {
  assert.ok(matchesAnswer("Don't go", ["Dont go"]));
  assert.ok(matchesAnswer("Don’t go", ["don't go"]));
  assert.ok(matchesAnswer("OÙ EST LA GARE", ["Où est la gare"]));
});

test("needs a reading before it accepts a romanized answer", () => {
  assert.ok(!matchesAnswer("kohi o kudasai", ["コーヒーをください"]));
  assert.ok(!matchesAnswer("kohi o kudasai", ["コーヒーをください"], ""));
});

test("accepts a macron-marked reading and rejects a non-Latin attempt against a reading", () => {
  assert.ok(matchesAnswer("kōhī o kudasai", ["コーヒーをください"], "kōhī o kudasai"));
  assert.ok(!matchesAnswer("水をください", ["コーヒーをください"], "kōhī o kudasai"));
});

test("matches any accepted answer in the list", () => {
  const accepted = ["水をください", "みずをください"];
  assert.ok(matchesAnswer("みずをください", accepted));
  assert.ok(matchesAnswer("水をください！", accepted));
  assert.ok(!matchesAnswer("お茶をください", accepted));
});
