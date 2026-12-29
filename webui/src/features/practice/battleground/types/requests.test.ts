// src/features/practice/battleground/types/requests.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BattleDebriefRequestSchema, BattleOpeningRequestSchema, BattleRoundRequestSchema } from "./index";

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

const round = {
  context,
  round_number: 1,
  current_challenge: challenge,
  user_response: "Hold the east gate.",
  user_health: 80,
  opponent_health: 70,
  opponent_learning_log: "",
};

describe("BattleOpeningRequestSchema", () => {
  it("accepts health at both ends of the 0-100 range (boundary)", () => {
    assert.equal(BattleOpeningRequestSchema.safeParse({ context, user_health: 0, opponent_health: 100 }).success, true);
  });

  it("rejects health outside 0-100 or not an integer (invalid input)", () => {
    for (const bad of [-1, 101, 50.5]) {
      assert.equal(
        BattleOpeningRequestSchema.safeParse({ context, user_health: bad, opponent_health: 70 }).success,
        false,
        String(bad),
      );
    }
  });
});

describe("BattleRoundRequestSchema", () => {
  it("accepts a move with surrounding spaces, trimming it (happy path)", () => {
    const parsed = BattleRoundRequestSchema.safeParse({ ...round, user_response: "  Hold the gate.  " });
    assert.equal(parsed.success, true);
    if (parsed.success) assert.equal(parsed.data.user_response, "Hold the gate.");
  });

  it("rejects an empty or whitespace-only move (empty state)", () => {
    for (const move of ["", "   \n\t "]) {
      const result = BattleRoundRequestSchema.safeParse({ ...round, user_response: move });
      assert.equal(result.success, false);
      if (!result.success) assert.equal(result.error.issues[0]?.message, "Write your move first");
    }
  });

  it("accepts a move of exactly 4000 characters and rejects 4001 (boundary)", () => {
    assert.equal(BattleRoundRequestSchema.safeParse({ ...round, user_response: "a".repeat(4000) }).success, true);
    assert.equal(BattleRoundRequestSchema.safeParse({ ...round, user_response: "a".repeat(4001) }).success, false);
  });

  it("rejects a round number below 1 (invalid input)", () => {
    assert.equal(BattleRoundRequestSchema.safeParse({ ...round, round_number: 0 }).success, false);
  });
});

describe("BattleDebriefRequestSchema", () => {
  const rounds = [{ round: 1, tactic: "ambush", move: "Hold.", score: 0.5 }];

  it("accepts one to thirty rounds (happy path and boundary)", () => {
    assert.equal(BattleDebriefRequestSchema.safeParse({ context, mission_objective: "m", outcome: "o", rounds }).success, true);
    const thirty = Array.from({ length: 30 }, (_, i) => ({ ...rounds[0], round: i + 1 }));
    assert.equal(BattleDebriefRequestSchema.safeParse({ context, mission_objective: "m", outcome: "o", rounds: thirty }).success, true);
  });

  it("rejects a battle with no rounds, with the page's message (empty state)", () => {
    const result = BattleDebriefRequestSchema.safeParse({ context, mission_objective: "m", outcome: "o", rounds: [] });
    assert.equal(result.success, false);
    if (!result.success) assert.equal(result.error.issues[0]?.message, "Play at least one round first");
  });

  it("rejects more than thirty rounds (boundary)", () => {
    const thirtyOne = Array.from({ length: 31 }, (_, i) => ({ ...rounds[0], round: i + 1 }));
    assert.equal(BattleDebriefRequestSchema.safeParse({ context, mission_objective: "m", outcome: "o", rounds: thirtyOne }).success, false);
  });

  it("rejects a score outside 0-1 (invalid input)", () => {
    const bad = [{ ...rounds[0], score: 1.2 }];
    assert.equal(BattleDebriefRequestSchema.safeParse({ context, mission_objective: "m", outcome: "o", rounds: bad }).success, false);
  });
});
