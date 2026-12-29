// src/features/practice/battleground/lib/schemas.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { battleTactics } from "../types";
import { debriefOutput, openingOutput, roundOutput, setupOutput } from "./schemas";

const challenge = {
  tactic_type: "ambush",
  briefing: "Smoke covers the north road.",
  challenge: "Hold the bridge until dusk.",
  question: "Do you send the reserve?",
  constraints: ["Two trucks only", "No radio before noon"],
  intel: "- Intercepted comms: a convoy moves at dawn",
};

const roundBody = {
  feedback: "Sound, but slow.",
  stronger_move: "Pre-position the reserve.",
  narrative: "The bridge holds. The convoy turns back.",
  battlefield_shift: "Momentum swings to you.",
  termination_reason: "",
  tactic_reason: "The opponent adapts to your reserve.",
  learning_log: "Cautious with reserves.",
  score: 0.7,
  health_impact_user: -5,
  health_impact_opponent: -10,
  is_terminated: false,
};

describe("model output schemas", () => {
  it("accept a complete opening challenge (happy path)", () => {
    const result = openingOutput.safeParse({
      tactic_reason: "A quiet probe suits this user.",
      learning_log: "Patient so far.",
      ...challenge,
    });
    assert.equal(result.success, true);
  });

  it("reject a tactic outside the fixed list (invalid input)", () => {
    const result = openingOutput.safeParse({
      tactic_reason: "x",
      learning_log: "x",
      ...challenge,
      tactic_type: "nuke_everything",
    });
    assert.equal(result.success, false);
  });

  it("accept every listed tactic name in a challenge", () => {
    for (const tactic of battleTactics) {
      assert.equal(openingOutput.safeParse({ tactic_reason: "x", learning_log: "x", ...challenge, tactic_type: tactic }).success, true, tactic);
    }
  });

  it("accept a round with a continuing battle (happy path)", () => {
    assert.equal(roundOutput.safeParse({ ...roundBody, ...challenge }).success, true);
  });

  it("reject a round missing the numeric score (error path)", () => {
    const { score: _score, ...withoutScore } = roundBody;
    assert.equal(roundOutput.safeParse({ ...withoutScore, ...challenge }).success, false);
  });

  it("reject setup with an empty scenario, which the page needs to show (empty state)", () => {
    const setup = {
      domain_used: "port defence",
      expertise_used: "logistics",
      style_used: "defensive",
      difficulty_assigned: "medium",
      user_profile: "a",
      opponent_profile: "b",
      opponent_strategy: "c",
      first_impression: "d",
      scenario_context: "",
      terrain: "t",
      mission_objective: "m",
      rules_of_engagement: ["r"],
      initial_user_health: 80,
      initial_opponent_health: 70,
    };
    assert.equal(setupOutput.safeParse(setup).success, false);
    assert.equal(setupOutput.safeParse({ ...setup, scenario_context: "A harbour under attack." }).success, true);
  });

  it("accept a debrief with 1-3 items and drills in the right shape (happy path)", () => {
    const result = debriefOutput.safeParse({
      summary: "Steady under pressure.",
      strengths: ["Round 1: held the gate"],
      mistakes: ["Round 2: late reserve"],
      opponent_read: "Waits for a delay before moving.",
      drills: [{ title: "Reserve timing", how: "Commit reserves before the second wave." }],
    });
    assert.equal(result.success, true);
  });

  it("reject a drill without a how field (error path)", () => {
    const result = debriefOutput.safeParse({
      summary: "s",
      strengths: [],
      mistakes: [],
      opponent_read: "o",
      drills: [{ title: "Only a title" }],
    });
    assert.equal(result.success, false);
  });
});
