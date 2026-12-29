// src/features/practice/battleground/actions/index.test.ts
// Only the validation paths: each returns a readable error before any model call is made.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { debriefAction, openingChallengeAction, resolveRoundAction, setupBattleAction } from "./index";

const setupValues = {
  name: "",
  expertise: "Maritime logistics",
  preferred_style: "random",
  background: "",
  topic: "Drone swarm attack on a port",
  difficulty: "random" as const,
  custom_notes: "",
};

const context = {
  domain: "port defence",
  difficulty: "medium" as const,
  scenario_context: "A harbour under attack.",
  terrain: "Fog.",
  user_profile: "Callsign Ash.",
  opponent_profile: "A rival fleet.",
};

const challenge = {
  tactic_type: "ambush" as const,
  briefing: "b",
  challenge: "c",
  question: "q",
  constraints: [],
  intel: "- i",
};

describe("setupBattleAction validation", () => {
  it("returns the form's message for an empty domain, without a model call (empty state)", async () => {
    const result = await setupBattleAction({ ...setupValues, topic: "  " });
    assert.deepEqual(result, { ok: false, error: "Pick or type a battleground domain" });
  });

  it("joins every failing message into one readable line (error path)", async () => {
    const result = await setupBattleAction({ ...setupValues, topic: "", expertise: "" });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.match(result.error, /Pick or type a battleground domain/);
      assert.match(result.error, /Pick or type your expertise/);
      assert.match(result.error, /\. /);
    }
  });
});

describe("openingChallengeAction validation", () => {
  it("rejects health outside 0-100 with a result, not a thrown error (invalid input)", async () => {
    const result = await openingChallengeAction({ context, user_health: 140, opponent_health: 70 });
    assert.equal(result.ok, false);
  });
});

describe("resolveRoundAction validation", () => {
  it("asks for a move when it is empty, without a model call (empty state)", async () => {
    const result = await resolveRoundAction({
      context,
      round_number: 1,
      current_challenge: challenge,
      user_response: "   ",
      user_health: 80,
      opponent_health: 70,
      opponent_learning_log: "",
    });
    assert.deepEqual(result, { ok: false, error: "Write your move first" });
  });
});

describe("debriefAction validation", () => {
  it("refuses a review of a battle with no rounds (empty state)", async () => {
    const result = await debriefAction({ context, mission_objective: "m", outcome: "o", rounds: [] });
    assert.deepEqual(result, { ok: false, error: "Play at least one round first" });
  });
});
