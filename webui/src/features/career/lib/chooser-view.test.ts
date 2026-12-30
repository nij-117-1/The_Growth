import assert from "node:assert/strict";
import { test } from "node:test";
import { choose, OPTIONS, rankOptions, type Interest } from "./chooser";
import { pickIdeas, reasonsFor } from "./chooser-view";

const names = (picks: readonly { name: string }[]) => picks.map((option) => option.name);

test("with nothing set aside, the ideas are the same three the chooser ranks first", () => {
  const cases: Array<[Interest[], number, boolean]> = [
    [[], 3, false],
    [["hands"], 5, true],
    [["words", "people"], 3, false],
  ];
  for (const [interests, hours, canSpend] of cases) {
    assert.deepEqual(names(pickIdeas(interests, hours, canSpend)), names(choose(interests, hours, canSpend)));
  }
});

test("setting an idea aside removes it and fills the gap with the next best, without repeats", () => {
  const first = pickIdeas(["computers"], 3, false);
  const skipped = [first[0].name];
  const next = pickIdeas(["computers"], 3, false, skipped);
  assert.equal(next.length, 3);
  assert.ok(!names(next).includes(first[0].name));
  assert.equal(new Set(names(next)).size, 3);
  // The replacements are the next ideas in the ranking, in the same order.
  const ranking = names(rankOptions(["computers"], 3, false)).filter((name) => !skipped.includes(name));
  assert.deepEqual(names(next), ranking.slice(0, 3));
});

test("when every idea is set aside, nothing is shown", () => {
  const all = OPTIONS.map((option) => option.name);
  assert.deepEqual(pickIdeas([], 5, true, all), []);
});

test("with fewer ideas left than three, it shows what is left", () => {
  // Setting aside all but the first two options leaves exactly two to show.
  const twoLeft = OPTIONS.slice(2).map((option) => option.name);
  const picks = pickIdeas([], 5, true, twoLeft);
  assert.equal(picks.length, 2);
  assert.ok(picks.every((option) => !twoLeft.includes(option.name)));
});

test("reasons name the picked interest only when it was picked", () => {
  const web = OPTIONS.find((option) => option.name === "Web pages");
  assert.ok(web);
  assert.ok(reasonsFor(web, ["computers"], 5, false).includes("You picked Computers"));
  assert.ok(!reasonsFor(web, ["people"], 5, false).some((reason) => reason.startsWith("You picked")));
});

test("reasons say whether the idea fits the weekly hours", () => {
  const web = OPTIONS.find((option) => option.name === "Web pages");
  assert.ok(web);
  assert.ok(reasonsFor(web, [], 5, false).includes("Fits your 5 hours a week"));
  assert.ok(reasonsFor(web, [], 3, false).includes("Needs about 5 hours a week"));
});

test("reasons say plainly when materials are needed", () => {
  const cooking = OPTIONS.find((option) => option.name === "Cooking");
  const web = OPTIONS.find((option) => option.name === "Web pages");
  assert.ok(cooking && web);
  assert.ok(reasonsFor(cooking, [], 5, true).includes("Some materials, which you said are fine"));
  assert.ok(reasonsFor(web, [], 5, false).includes("No materials needed"));
});
