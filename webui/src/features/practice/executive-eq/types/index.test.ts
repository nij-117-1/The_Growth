import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  EvaluateRequestSchema,
  EvaluateResponseSchema,
  HintRequestSchema,
  RANDOM_CHOICE,
  ScenarioFormSchema,
  TurnRequestSchema,
} from "./index";

describe("ScenarioFormSchema", () => {
  test("empty state: missing fields default to Random", () => {
    const parsed = ScenarioFormSchema.parse({});
    assert.deepEqual(parsed, {
      user_role: RANDOM_CHOICE,
      narrative_arc: RANDOM_CHOICE,
      learning_focus: RANDOM_CHOICE,
      difficulty_level: RANDOM_CHOICE,
      industry_context: RANDOM_CHOICE,
    });
  });

  test("custom text is trimmed", () => {
    assert.equal(ScenarioFormSchema.parse({ user_role: "  Head of Estates  " }).user_role, "Head of Estates");
  });

  test("boundary: 150 characters is accepted, 151 is rejected", () => {
    assert.equal(ScenarioFormSchema.parse({ industry_context: "a".repeat(150) }).industry_context.length, 150);
    const result = ScenarioFormSchema.safeParse({ industry_context: "a".repeat(151) });
    assert.equal(result.success, false);
    assert.equal(result.success ? "" : result.error.issues[0]?.message, "Keep custom values under 150 characters");
  });
});

describe("TurnRequestSchema", () => {
  const valid = { narrative_arc: "Get budget approved", learning_focus: "assertive_silence", seed: "wants a delay" };

  test("happy path: minimal valid request, chat history defaults to empty", () => {
    const parsed = TurnRequestSchema.parse(valid);
    assert.deepEqual(parsed.chat_history, []);
  });

  const invalid: [string, Record<string, unknown>][] = [
    ["empty narrative arc", { narrative_arc: "" }],
    ["empty learning focus", { learning_focus: " " }],
    ["empty seed", { seed: "" }],
    ["malformed chat line", { chat_history: [{ role: "user" }] }],
  ];
  for (const [name, patch] of invalid) {
    test(`rejects ${name}`, () => {
      assert.equal(TurnRequestSchema.safeParse({ ...valid, ...patch }).success, false);
    });
  }
});

describe("EvaluateRequestSchema and HintRequestSchema", () => {
  const evaluate = {
    scenario_context: "The room is tense.",
    npc_last_statement: "Can you deliver by Friday?",
    user_response: "Not by Friday, but I can commit to Tuesday.",
    learning_focus: "diplomatic_refusal",
  };

  test("happy path: a complete evaluation request parses", () => {
    assert.equal(EvaluateRequestSchema.safeParse(evaluate).success, true);
  });

  test("a blank user response is rejected, so nothing is sent to the coach", () => {
    assert.equal(EvaluateRequestSchema.safeParse({ ...evaluate, user_response: "" }).success, false);
  });

  test("a hint request needs the NPC's last line", () => {
    const { npc_last_statement, ...rest } = evaluate;
    assert.equal(HintRequestSchema.safeParse(rest).success, false);
    assert.equal(HintRequestSchema.safeParse({ ...rest, npc_last_statement }).success, true);
  });
});

describe("EvaluateResponseSchema", () => {
  const response = {
    subtext_accuracy: "Partly.",
    status_impact: "Maintained",
    strategic_grade: "B",
    strengths: ["Clear"],
    critical_flaws: [],
    the_rewritten_pro_move: "Tuesday is firm.",
    coaching_tip: "Name the date.",
  };

  test("happy path: a well-formed review parses and status defaults to success", () => {
    assert.equal(EvaluateResponseSchema.parse(response).status, "success");
  });

  const invalid: [string, Record<string, unknown>][] = [
    ["an unknown status impact", { status_impact: "Doubled" }],
    ["a grade outside A to F", { strategic_grade: "E" }],
    ["a lowercase grade", { strategic_grade: "b" }],
  ];
  for (const [name, patch] of invalid) {
    test(`rejects ${name}`, () => {
      assert.equal(EvaluateResponseSchema.safeParse({ ...response, ...patch }).success, false);
    });
  }
});
