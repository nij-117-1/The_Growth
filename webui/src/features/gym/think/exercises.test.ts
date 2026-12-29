import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, exercisesFor, findExercise } from "../catalog";
import { thinkExercises } from "./exercises";

test("think exercises have unique think-prefixed ids and enough starters", () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length, "ids must be unique across all apps");
  for (const exercise of thinkExercises) {
    assert.match(exercise.id, /^think-[a-z-]+$/);
    assert.equal(exercise.app, "think");
    assert.ok(exercise.starters.length >= 5, exercise.id);
  }
});

test("Argument Checker is found by its route id and listed under Think", () => {
  const exercise = findExercise("think-argument");
  assert.ok(exercise);
  assert.equal(exercise.title, "Argument Checker");
  assert.ok(exercisesFor("think").some((e) => e.id === "think-argument"));
});

test("unknown or unsafe ids find nothing, so the page can show not found", () => {
  for (const id of ["", "think-missing", "../think-argument", "THINK-ARGUMENT"]) {
    assert.equal(findExercise(id), undefined, JSON.stringify(id));
  }
});

test("every Argument Checker starter presents an argument and asks the question", () => {
  const exercise = findExercise("think-argument");
  assert.ok(exercise);
  for (const starter of exercise.starters) {
    assert.match(starter, /^“.+”/, "starter should open with a quoted argument");
    assert.match(starter, /What is weak here, and what would make it stronger\?$/);
  }
  assert.equal(new Set(exercise.starters).size, exercise.starters.length, "starters should not repeat");
});
