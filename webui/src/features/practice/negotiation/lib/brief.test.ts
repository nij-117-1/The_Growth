// Tests for the brief filters: each side must only see what it would really know.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { NegotiationScenario } from "../types";
import { coachBrief, opponentBrief } from "./brief";

function scenario(overrides: Partial<NegotiationScenario> = {}): NegotiationScenario {
  return {
    title: "Office move",
    context: "A small firm is moving to a new office.",
    your_role: "Operations lead",
    your_goal: "Secret trainee goal",
    your_constraints: "Secret trainee limit",
    opponent_role: "Landlord",
    opponent_goal: "Secret landlord goal",
    opponent_constraints: "Secret landlord limit",
    key_issues: ["rent", "term length"],
    starting_stance_opponent: "We need a firm answer today.",
    your_walk_away: "Secret walk-away point",
    ...overrides,
  };
}

test("opponentBrief removes the trainee's goal, limits and walk-away", () => {
  const visible = opponentBrief(scenario());
  assert.equal("your_goal" in visible, false);
  assert.equal("your_constraints" in visible, false);
  assert.equal("your_walk_away" in visible, false);
});

test("opponentBrief keeps the opponent's own brief and the shared context", () => {
  const visible = opponentBrief(scenario());
  assert.equal(visible.opponent_goal, "Secret landlord goal");
  assert.equal(visible.opponent_constraints, "Secret landlord limit");
  assert.equal(visible.opponent_role, "Landlord");
  assert.equal(visible.your_role, "Operations lead");
  assert.deepEqual(visible.key_issues, ["rent", "term length"]);
  assert.equal(visible.starting_stance_opponent, "We need a firm answer today.");
});

test("coachBrief removes the opponent's goal and limits", () => {
  const visible = coachBrief(scenario());
  assert.equal("opponent_goal" in visible, false);
  assert.equal("opponent_constraints" in visible, false);
});

test("coachBrief keeps the trainee's own goal, limits and walk-away", () => {
  const visible = coachBrief(scenario());
  assert.equal(visible.your_goal, "Secret trainee goal");
  assert.equal(visible.your_constraints, "Secret trainee limit");
  assert.equal(visible.your_walk_away, "Secret walk-away point");
});

test("neither filter changes the scenario it was given", () => {
  const original = scenario();
  const snapshot = structuredClone(original);
  opponentBrief(original);
  coachBrief(original);
  assert.deepEqual(original, snapshot);
});

test("a scenario saved without a walk-away still filters cleanly", () => {
  const { your_walk_away: _omit, ...withoutWalkAway } = scenario();
  const visible = opponentBrief(withoutWalkAway as NegotiationScenario);
  assert.equal("your_walk_away" in visible, false);
  assert.equal(visible.opponent_goal, "Secret landlord goal");
});
