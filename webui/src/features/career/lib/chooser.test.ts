import assert from "node:assert/strict";
import { test } from "node:test";
import { choose, INTERESTS, OPTIONS, type Interest, type Option } from "./chooser";

const names = (picks: readonly Option[]) => picks.map((option) => option.name);

test("every option points at a real interest and has a trial", () => {
  const keys = Object.keys(INTERESTS);
  const seen = new Set<string>();
  for (const option of OPTIONS) {
    assert.ok(keys.includes(option.interest), `${option.name} has an unknown interest`);
    assert.ok(option.trial.length > 0, `${option.name} has no trial`);
    assert.ok(!seen.has(option.name), `${option.name} is listed twice`);
    seen.add(option.name);
  }
});

test("always returns exactly three different options", () => {
  const cases: Array<[Interest[], number, boolean]> = [
    [[], 3, false],
    [[], 5, true],
    [["computers", "people", "words", "hands"], 3, false],
    [["hands"], 5, true],
  ];
  for (const [interests, hours, canSpend] of cases) {
    const picks = choose(interests, hours, canSpend);
    assert.equal(picks.length, 3);
    assert.equal(new Set(names(picks)).size, 3);
  }
});

test("does not change the shared option list", () => {
  const before = JSON.stringify(OPTIONS);
  choose(["hands"], 5, true);
  assert.equal(JSON.stringify(OPTIONS), before);
});

test("a chosen interest always beats options from other interests", () => {
  for (const interest of Object.keys(INTERESTS) as Interest[]) {
    for (const [hours, canSpend] of [[3, false], [3, true], [5, false], [5, true]] as const) {
      const [first] = choose([interest], hours, canSpend);
      assert.equal(first.interest, interest, `${interest} at ${hours}h, spend ${canSpend}`);
    }
  }
});

test("with two interests picked, both are represented before any other interest", () => {
  const picks = choose(["computers", "words"], 3, false);
  assert.ok(picks.every((option) => option.interest === "computers" || option.interest === "words"));
});

test("time: with 3 hours a week, a 3-hour option of the same interest ranks above a 5-hour one", () => {
  // Web pages (5 hours) and Spreadsheets / Computer support (3 hours) share the "computers" interest.
  const picks = choose(["computers"], 3, false);
  const order = names(picks);
  assert.ok(order.indexOf("Web pages") > order.indexOf("Spreadsheets and data"));
  assert.ok(order.indexOf("Web pages") > order.indexOf("Computer support"));
});

test("time: with 5 hours a week, the 5-hour option is no longer penalised", () => {
  const picks = choose(["computers"], 5, false);
  assert.ok(names(picks).includes("Web pages"));
  assert.equal(picks.filter((o) => o.interest === "computers").length, 3);
});

test("money: with no spending allowed, free options rank above costly ones of the same interest", () => {
  const picks = choose(["hands"], 5, false);
  const costly = picks.filter((option) => option.costs);
  const free = picks.filter((option) => !option.costs);
  assert.ok(free.length >= 1);
  if (costly.length > 0) {
    assert.ok(names(picks).indexOf(free[0].name) < names(picks).indexOf(costly[0].name));
  }
});

test("money: allowing spending makes costly options eligible again", () => {
  const picks = choose(["hands"], 5, true);
  assert.ok(names(picks).includes("Cooking"));
  assert.ok(names(picks).includes("Sewing and repair"));
});

test("no interests picked: options that fit the time and budget come first", () => {
  const picks = choose([], 3, false);
  for (const option of picks) {
    assert.ok(option.hours <= 3, `${option.name} needs more than 3 hours`);
    assert.equal(option.costs, false, `${option.name} costs money`);
  }
});

test("is deterministic for the same input", () => {
  assert.deepEqual(names(choose(["words"], 5, true)), names(choose(["words"], 5, true)));
});
