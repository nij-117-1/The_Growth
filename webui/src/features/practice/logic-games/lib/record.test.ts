// Checks what a finished Logic Games round writes, and the XP it earns, against docs/GAME_RULES.md.
import test from "node:test";
import assert from "node:assert/strict";
import { score } from "../../../activity-log/lib/xp";
import { difficultyPoint, LOGIC_CAP_GROUP, roundEntry, roundXpBeforeCap, type LogicRoundFacts } from "./record";

const base: LogicRoundFacts = {
  game: "riddle",
  roundId: "r1",
  solved: true,
  hints: 0,
  difficulty: 3,
  where: { skillId: "py", subskillId: "dec" },
  day: "2027-01-05",
  at: "2027-01-05T10:00:00.000Z",
};

test("a solved riddle writes one measured Mind entry, keyed by game and round", () => {
  const entry = roundEntry(base);
  assert.equal(entry.key, "riddle:r1");
  assert.equal(entry.area, "mind");
  assert.equal(entry.proof, "measured");
  assert.equal(entry.source, "practice");
  assert.equal(entry.label, "Riddle");
  assert.equal(entry.correct, 1);
  assert.equal(entry.total, 1);
  assert.equal(entry.masterSubjectId, "py");
  assert.equal(entry.subskillId, "dec");
  assert.equal(entry.capGroup, LOGIC_CAP_GROUP);
});

test("a round that was given up is correct 0 of 1, and a General round has no skill", () => {
  const entry = roundEntry({ ...base, solved: false, where: null });
  assert.equal(entry.correct, 0);
  assert.equal(entry.masterSubjectId, null);
  assert.equal(entry.subskillId, undefined);
});

test("XP before the cap: a good, hard riddle with no hint gives 20 + 25", () => {
  assert.equal(roundXpBeforeCap(roundEntry(base)), 45);
});

test("XP before the cap: one hint halves the bonus, two remove it, a failed round gives the 20 for the work", () => {
  assert.equal(roundXpBeforeCap(roundEntry({ ...base, hints: 1 })), 20 + 12);
  assert.equal(roundXpBeforeCap(roundEntry({ ...base, hints: 2 })), 20);
  assert.equal(roundXpBeforeCap(roundEntry({ ...base, solved: false })), 20);
});

test("a guess game at Expert gives 20 + 40 when solved with no hints", () => {
  assert.equal(roundXpBeforeCap(roundEntry({ ...base, game: "guess-game", difficulty: 4 })), 60);
});

test("the three games share one daily cap: the fourth round of the day earns 0", () => {
  const games: LogicRoundFacts["game"][] = ["puzzle", "riddle", "guess-game", "riddle"];
  const log = games.map((game, index) => roundEntry({ ...base, game, roundId: `x${index}` }));
  // Three rounds earn their full XP; the fourth earns nothing.
  const firstThree = roundXpBeforeCap(log[0]) + roundXpBeforeCap(log[1]) + roundXpBeforeCap(log[2]);
  assert.equal(score(log).total, firstThree);
});

test("difficulty names map to points per game, and an unknown name gives none", () => {
  assert.equal(difficultyPoint("riddle", "novice"), 1);
  assert.equal(difficultyPoint("riddle", "genius"), 4);
  assert.equal(difficultyPoint("guess-game", "expert"), 4);
  assert.equal(difficultyPoint("guess-game", "novice"), undefined);
  assert.equal(difficultyPoint("puzzle", undefined), undefined);
});
