import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_INFO, EXERCISES, findExercise } from "../catalog";
import { feelExercises } from "./exercises";
import { suggestsDanger } from "./lib/safety";

const exercise = findExercise("feel-perspective");

test("the Perspective Switch exercise is registered and found by its route id", () => {
  assert.ok(exercise, "feel-perspective must be in the catalog");
  assert.equal(findExercise("feel-perspective"), feelExercises.find((e) => e.id === "feel-perspective"));
  assert.equal(EXERCISES.filter((e) => e.id === "feel-perspective").length, 1);
  assert.equal(findExercise("feel-perspective-missing"), undefined);
});

test("the exercise is a private, text-only Feel exercise", () => {
  assert.ok(exercise);
  assert.equal(exercise.app, "feel");
  assert.equal(exercise.input, "text");
  assert.equal(exercise.private, true);
  assert.equal(exercise.usesField, undefined);
  assert.equal(exercise.askStuck, undefined);
  assert.equal(exercise.title, "Perspective Switch");
  assert.equal(exercise.group, "Understand others");
  assert.ok(exercise.minutes > 0);
});

test("the exercise has the text it needs: title, blurb, placeholder, challenge and coach note", () => {
  assert.ok(exercise);
  for (const field of ["title", "blurb", "challenge", "coach", "placeholder"] as const) {
    assert.ok(exercise[field].trim().length > 0, field);
  }
});

test("the starters are at least five, unique, non-empty and within the attempt limit", () => {
  assert.ok(exercise);
  assert.ok(exercise.starters.length >= 5);
  assert.equal(new Set(exercise.starters).size, exercise.starters.length);
  for (const starter of exercise.starters) {
    assert.ok(starter.trim().length > 0);
    assert.ok(starter.length <= 2000, starter);
  }
});

test("no starter task trips the local danger check, so the safety note only shows for real text", () => {
  assert.ok(exercise);
  for (const starter of exercise.starters) {
    assert.equal(suggestsDanger(starter), false, starter);
  }
});

test("the danger check still flags a clearly unsafe disagreement write-up", () => {
  const unsafe = [
    "My brother said he threatens me if I keep arguing. Tell it as him.",
    "Tell it as the other person: I want to end it all after this fight.",
  ];
  for (const text of unsafe) assert.equal(suggestsDanger(text), true, text);
});

test("the AI instructions keep the safety and no-score rules", () => {
  assert.ok(exercise);
  assert.match(exercise.coach, /not therapy/);
  assert.match(exercise.coach, /emergency services/);
  assert.match(exercise.coach, /Do not diagnose/);
  assert.match(exercise.coach, /emotional intelligence score/);
});

test("the AI task writer keeps the exercise safe and non-violent", () => {
  assert.ok(exercise);
  assert.match(exercise.challenge, /no violence, abuse or self-harm/);
});

test("the back link defaults to the Feel app page, and that page exists", () => {
  assert.equal(APP_INFO.feel.href, "/personal/feel");
  const page = path.join(process.cwd(), "src/app/(authenticated)/personal/feel/page.tsx");
  assert.equal(existsSync(page), true);
});
