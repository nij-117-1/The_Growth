import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "../../think/lib/rng";
import { FEATURES, makePeople } from "./generate";
import { sizeFor, standings, MAX_LEVEL } from "./levels";
import { scoreInOrder } from "./score";
import { logPractice, readPracticeLog } from "../../practice/lib/store";

test("names round size grows with level and stays within the people that can be told apart", () => {
  const table: [level: number, size: number][] = [
    [1, 3],
    [2, 4],
    [5, 7],
    [9, 11],
    [10, 12],
    [11, 12],
  ];
  for (const [level, size] of table) assert.equal(sizeFor("names", level), size, `level ${level}`);
  assert.ok(sizeFor("names", MAX_LEVEL) <= FEATURES.length);
});

test("makePeople gives distinct, labelled people for each round size", () => {
  for (const count of [3, 6, 12]) {
    const people = makePeople(createRng(count * 11), count);
    assert.equal(people.length, count);
    assert.equal(new Set(people.map((p) => p.name)).size, count, `names distinct at ${count}`);
    assert.equal(new Set(people.map((p) => p.feature)).size, count, `features distinct at ${count}`);
    for (const person of people) {
      assert.match(person.name, /^[A-Z][a-z]+$/);
      const feature = FEATURES.find((f) => f.id === person.feature);
      assert.equal(person.description, feature?.text, `description matches feature for ${person.name}`);
    }
  }
});

test("makePeople is repeatable for the same seed and varies for a different seed", () => {
  assert.deepEqual(makePeople(createRng(42), 8), makePeople(createRng(42), 8));
  assert.notDeepEqual(makePeople(createRng(42), 8), makePeople(createRng(43), 8));
});

test("names are marked by position, ignoring case, spaces and punctuation", () => {
  const expected = ["Amara", "Ben", "Carla"];
  const table: [string, readonly string[], number][] = [
    ["all right", ["Amara", "Ben", "Carla"], 3],
    ["case and spacing ignored", [" amara ", "BEN", "carla."], 3],
    ["one blank", ["Amara", "", "Carla"], 2],
    ["one wrong name", ["Amara", "Dana", "Carla"], 2],
    ["names in the wrong order do not count", ["Ben", "Amara", "Carla"], 1],
    ["fewer answers than people", ["Amara"], 1],
    ["extra answers are ignored", ["Amara", "Ben", "Carla", "Dana"], 3],
    ["nothing typed", [], 0],
  ];
  for (const [label, typed, correct] of table) {
    const score = scoreInOrder(expected, typed);
    assert.equal(score.correct, correct, label);
    assert.equal(score.total, expected.length, `${label}: total`);
  }
});

test("a strong names round raises the level, and only names rounds count for it", () => {
  const at = "2026-01-01T00:00:00.000Z";
  const result = standings([
    { at, kind: "memory", activity: "names", correct: 3, total: 3, ms: 10 },
    { at, kind: "memory", activity: "names", correct: 1, total: 4, ms: 10 },
    { at, kind: "check", activity: "names", correct: 4, total: 4, ms: 10 },
  ]);
  assert.deepEqual(result.names, { level: 1, last: { correct: 1, total: 4 } });
  assert.deepEqual(result.words, { level: 1, last: null });
});

test("practice history is per user: one user's names rounds are not shown to another", async () => {
  await logPractice("ana-test", { kind: "memory", activity: "names", correct: 3, total: 3, ms: 900 });
  const mine = standings(await readPracticeLog("ana-test"));
  const theirs = standings(await readPracticeLog("ben-test"));
  assert.deepEqual(mine.names.last, { correct: 3, total: 3 });
  assert.equal(mine.names.level, 2);
  assert.deepEqual(theirs.names, { level: 1, last: null });
  assert.deepEqual(await readPracticeLog("ben-test"), []);
});

test("practice history rejects a username that could escape the data folder", async () => {
  await assert.rejects(readPracticeLog("../ana-test"), /Invalid username/);
  await assert.rejects(logPractice("..", { kind: "memory", activity: "names", correct: 1, total: 1, ms: null }), /Invalid username/);
});
