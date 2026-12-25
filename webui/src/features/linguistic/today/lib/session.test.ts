import assert from "node:assert/strict";
import { test } from "node:test";
import { PLACES } from "../../shared/places";
import { currentSession, isMistake, newSession, nextStep, pickPlace } from "./session";

const entry = (topic: string, lastAt: string, activity = "trainer") => ({
  language: "Japanese",
  activity,
  topic,
  times: 1,
  lastAt,
});

test("picks the first place not practised by situation or trainer", () => {
  assert.equal(pickPlace(PLACES, []).id, PLACES[0].id);
  const practice = [entry(PLACES[0].id, "2026-01-01", "situation"), entry(PLACES[1].id, "2026-01-01", "roleplay")];
  assert.equal(pickPlace(PLACES, practice).id, PLACES[1].id);
});

test("when all are practised, picks the least recent by its latest visit", () => {
  const practice = PLACES.map((place) => entry(place.id, "2026-05-01"));
  practice[2] = entry(PLACES[2].id, "2026-01-01");
  practice[3] = entry(PLACES[3].id, "2026-02-01");
  assert.equal(pickPlace(PLACES, practice).id, PLACES[2].id);
  assert.equal(pickPlace(PLACES, [...practice, entry(PLACES[2].id, "2026-06-01", "situation")]).id, PLACES[3].id);
});

test("starts at review only when words are due, and steps stop at done", () => {
  assert.equal(newSession("cafe", "2026-01-01T00:00:00Z", 2).step, "review");
  assert.equal(newSession("cafe", "2026-01-01T00:00:00Z", 0).step, "learn");
  assert.equal(nextStep("scene"), "done");
  assert.equal(nextStep("done"), "done");
});

test("keeps a recent session and drops an old or damaged one", () => {
  const session = newSession("cafe", "2026-01-01T00:00:00Z", 0);
  assert.deepEqual(currentSession(session, "2026-01-01T05:00:00Z"), session);
  assert.equal(currentSession(session, "2026-01-02T00:00:00Z"), null);
  assert.equal(currentSession({ step: "learn" }, "2026-01-01T00:00:00Z"), null);
});

test("punctuation and spacing are not mistakes", () => {
  assert.equal(isMistake("こんにちは", "こんにちは。", false), false);
  assert.equal(isMistake("I goes", "I go", false), true);
  assert.equal(isMistake("I goes", "I go", true), false);
});
