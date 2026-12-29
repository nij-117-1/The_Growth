import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise, exercisesFor } from "../catalog";
import { readAttempts, updateAttempts } from "../lib/store";
import type { Attempt } from "../types";
import { thinkExercises } from "./exercises";

const ID = "think-problem-lab";
const METHODS = ["five whys", "break it into parts", "work backwards", "list options and trade-offs", "test the riskiest assumption"];

const lab = thinkExercises.find((e) => e.id === ID);

test("the lab is registered in the catalog and found by its route id", () => {
  assert.ok(lab, "exercise defined");
  assert.equal(findExercise(ID), lab);
  assert.ok(exercisesFor("think").some((e) => e.id === ID));
});

test("unknown or near-miss ids find nothing", () => {
  for (const id of ["", "think-problem", "THINK-PROBLEM-LAB", "think-problem-lab ", "../think-problem-lab"]) {
    assert.equal(findExercise(id), undefined, JSON.stringify(id));
  }
});

test("the lab is a text exercise with a sensible time and title", () => {
  assert.ok(lab);
  assert.equal(lab.app, "think");
  assert.equal(lab.input, "text");
  assert.equal(lab.title, "Problem Solving Lab");
  assert.ok(lab.minutes > 0 && lab.minutes <= 30);
  assert.ok(lab.blurb.trim().length > 0 && lab.challenge.trim().length > 0 && lab.coach.trim().length > 0);
  assert.ok(lab.placeholder.trim().length > 0);
});

test("there are at least five starters, each with a Method line and a Problem line", () => {
  assert.ok(lab);
  assert.ok(lab.starters.length >= 5);
  for (const starter of lab.starters) {
    assert.match(starter, /^Method: [\s\S]+\n\nProblem: [\s\S]+/, `starter shape: ${starter}`);
    assert.ok(starter.length <= 2000, "starter fits the input limit");
  }
});

test("every starter offers the reader a way to use their own problem", () => {
  assert.ok(lab);
  for (const starter of lab.starters) {
    assert.match(starter, /Or use a real problem of your own\.$/);
  }
});

test("starters use more than one of the methods the challenge lists", () => {
  assert.ok(lab);
  const used = new Set(METHODS.filter((m) => lab.starters.some((s) => s.toLowerCase().startsWith(`method: ${m}`))));
  assert.ok(used.size >= 3, `methods used: ${[...used].join(", ")}`);
});

test("attempts for this lab stay with the user who saved them", async () => {
  const alice = "alice_example";
  const bob = "bob_example";
  const attempt: Attempt = {
    id: "lab-attempt-1",
    exerciseId: ID,
    app: "think",
    field: "",
    prompt: "A café loses money.",
    response: "The problem is rent. Using the method: 1 cost, 2 sales.",
    feedback: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
  };
  await updateAttempts(alice, () => [attempt]);

  const own = await readAttempts(alice);
  assert.deepEqual(own.map((a) => a.id), ["lab-attempt-1"]);
  assert.equal(own[0].exerciseId, ID);

  assert.deepEqual(await readAttempts(bob), []);
});

test("a user with no saved attempts gets an empty list, not an error", async () => {
  assert.deepEqual(await readAttempts("carol_example"), []);
});
