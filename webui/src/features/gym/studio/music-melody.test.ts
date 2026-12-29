import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";

// The route /gym/x/studio-music-melody is the generic [id] page; this checks the exercise it loads.
const ID = "studio-music-melody";

test("the melody route id resolves to the music melody exercise", () => {
  const exercise = findExercise(ID);
  assert.ok(exercise, "exercise found");
  assert.equal(exercise.id, ID);
  assert.equal(exercise.app, "studio");
  assert.equal(exercise.group, "Music");
  assert.equal(exercise.title, "Melody and chord builder");
  assert.equal(exercise.minutes, 15);
});

test("unknown or near-miss ids do not resolve", () => {
  for (const id of ["", "studio-music-melod", "studio-music-melody/", "STUDIO-MUSIC-MELODY", "studio-music-melody "]) {
    assert.equal(findExercise(id), undefined, JSON.stringify(id));
  }
});

test("melody takes text only and does not ask for the field", () => {
  const exercise = findExercise(ID)!;
  assert.equal(exercise.input, "text");
  assert.equal(exercise.usesField, undefined, "usesField is not set for a fixed studio");
  assert.match(exercise.placeholder ?? "", /notes or chords/i);
});

test("melody tells the AI it only gets text and must not claim to hear the tune", () => {
  const exercise = findExercise(ID)!;
  assert.match(exercise.coach, /You only get text/);
  assert.match(exercise.coach, /This is the Music studio/);
  assert.match(exercise.challenge, /key, a length and a mood/);
  assert.match(exercise.blurb, /Write a short tune or chord loop\./);
});

test("melody has at least five distinct starter tasks, all filled in", () => {
  const exercise = findExercise(ID)!;
  assert.ok(exercise.starters.length >= 5);
  assert.equal(new Set(exercise.starters).size, exercise.starters.length);
  for (const s of exercise.starters) {
    assert.ok(s.trim().length > 0 && s.length <= 2000, s);
  }
});

test("back link returns to the Music studio", () => {
  const exercise = findExercise(ID)! as { back?: { href: string; label: string } };
  assert.deepEqual(exercise.back, { href: "/create/studio/music", label: "Music" });
});
