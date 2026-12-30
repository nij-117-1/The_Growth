import { test } from "node:test";
import assert from "node:assert/strict";
import type { Attempt } from "../../types";
import { summarizeRounds } from "./history";

const ID = "create-idea-gym";

function attempt(overrides: Partial<Attempt>): Attempt {
  return {
    id: "a1",
    exerciseId: ID,
    app: "create",
    field: "",
    prompt: "How could a long wait in a queue become enjoyable?",
    response: "Best idea: Music stop\n\nAll ideas (2):\n- Music stop\n- Queue bingo",
    feedback: null,
    createdAt: "2026-12-28T10:00:00.000Z",
    updatedAt: "2026-12-28T10:00:00.000Z",
    ...overrides,
  };
}

test("summarizeRounds reads the best idea, idea count and date", () => {
  const [round] = summarizeRounds([attempt({})], ID);
  assert.deepEqual(round, {
    id: "a1",
    topic: "How could a long wait in a queue become enjoyable?",
    best: "Music stop",
    ideas: 2,
    date: "2026-12-28",
  });
});

test("summarizeRounds ignores other exercises and other apps", () => {
  const rounds = summarizeRounds(
    [attempt({ id: "other", exerciseId: "create-mixer" }), attempt({ id: "wrong-app", app: "think" }), attempt({ id: "mine" })],
    ID,
  );
  assert.deepEqual(rounds.map((round) => round.id), ["mine"]);
});

test("summarizeRounds lists newest first and keeps the limit", () => {
  const list = [1, 2, 3].map((n) => attempt({ id: `r${n}`, updatedAt: `2026-12-0${n}T00:00:00.000Z` }));
  const rounds = summarizeRounds(list, ID, 2);
  assert.deepEqual(rounds.map((round) => round.id), ["r3", "r2"]);
});

test("summarizeRounds falls back to counting lines when the count line was cut off", () => {
  const cut = "Best idea: Bench\n\nMade better: ...\n\nAll ideas";
  const withLines = "Best idea: Bench\n\nAll ideas (9):\n- Bench\n- Lamp";
  assert.equal(summarizeRounds([attempt({ response: cut })], ID)[0].ideas, 0);
  assert.equal(summarizeRounds([attempt({ response: withLines })], ID)[0].ideas, 9);
});

test("summarizeRounds gives an empty best idea when the text has none", () => {
  const [round] = summarizeRounds([attempt({ response: "Some free text" })], ID);
  assert.equal(round.best, "");
  assert.equal(round.ideas, 0);
});

test("summarizeRounds does not change the input list", () => {
  const list = [attempt({ id: "b", updatedAt: "2026-12-02T00:00:00.000Z" }), attempt({ id: "a", updatedAt: "2026-12-01T00:00:00.000Z" })];
  summarizeRounds(list, ID);
  assert.deepEqual(list.map((item) => item.id), ["b", "a"]);
});
