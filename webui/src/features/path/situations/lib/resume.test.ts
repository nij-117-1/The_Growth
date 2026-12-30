import test from "node:test";
import assert from "node:assert/strict";
import { PACK_IDS } from "../../types";
import { SCENARIOS, TEAM_SCENARIOS } from "../scenarios";
import type { SavedFeedback } from "../types";
import { latestSaved, scenarioForSaved } from "./resume";

const record = (title: string, id = "1"): SavedFeedback => ({
  id,
  pathId: "",
  title,
  wentWell: "w",
  changeOne: "c",
  betterLine: "b",
  createdAt: "2026-01-01T00:00:00.000Z",
});

test("a saved title finds its own pack scenario", () => {
  const sport = SCENARIOS.sport[0];
  assert.deepEqual(scenarioForSaved(record(sport.title), "general"), { pack: "sport", scenario: sport });
});

test("a team scenario opens under the pack being viewed", () => {
  const team = TEAM_SCENARIOS[0];
  assert.deepEqual(scenarioForSaved(record(team.title), "medicine"), { pack: "medicine", scenario: team });
});

test("own situations and unknown titles have nothing to practise again", () => {
  assert.equal(scenarioForSaved(record("Own: My head teacher"), "general"), null);
  assert.equal(scenarioForSaved(record("A scenario that was removed"), "general"), null);
});

test("every built-in scenario title resolves to itself", () => {
  for (const pack of PACK_IDS) {
    for (const scenario of SCENARIOS[pack]) {
      assert.equal(scenarioForSaved(record(scenario.title), "general")?.scenario.id, scenario.id);
    }
  }
});

test("latestSaved is the first record, and null for an empty list", () => {
  assert.equal(latestSaved([]), null);
  const newest = record("new", "2");
  assert.equal(latestSaved([newest, record("old", "1")]), newest);
});
