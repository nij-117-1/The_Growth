// src/features/practice/foresight-trainer/actions/index.test.ts
// These cover the input checks that run before any model call. No model is reached in these cases,
// so the tests need no API key or network.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { DecisionRequest, ScenarioFormValues } from "../types";
import { decideAction, reportAction, reviewDraftAction, startForesightAction } from "./index";

const validForm: ScenarioFormValues = {
  user_context: "",
  custom_instructions: "",
  role: "team lead",
  theme: "risk management",
  setting: "hospital",
  difficulty: "random",
  stakes: "random",
  max_scenes: "3",
};

const blueprint = {
  setting: "hospital",
  protagonist: "A ward manager",
  core_conflict: "Beds are short",
  stakes: "Patient safety",
  thinking_skill: "Trade-offs",
  tone: "Calm",
  hidden_variables: [],
};

const option = {
  id: "A",
  title: "Open a second ward",
  description: "Use the empty floor.",
  approach_type: "creative",
  risk_level: "medium" as const,
  time_cost: "slow" as const,
  hidden_tradeoff: "Staff stretched thin",
};

const validDecision: DecisionRequest = {
  blueprint,
  theme: "risk management",
  custom_instructions: "",
  scene_number: 1,
  max_scenes: 3,
  scene_narrative: "The fog rolls in.",
  decision_point: "Anchor or sail on?",
  options: [option],
  option_id: "A",
  custom_choice: "",
  reasoning: "Patient safety comes first.",
  history: [],
};

describe("startForesightAction (invalid input, no model call)", () => {
  const cases: [string, Partial<ScenarioFormValues>, string][] = [
    ["empty role", { role: "" }, "Pick or type a role"],
    ["blank skill", { theme: "   " }, "Pick or type a skill"],
    ["blank setting", { setting: "  " }, "Pick or type a setting"],
    ["role over 100 characters", { role: "x".repeat(101) }, "Keep the role under 100 characters"],
    ["situation over 600 characters", { user_context: "x".repeat(601) }, "Keep your situation under 600 characters"],
  ];

  for (const [name, change, message] of cases) {
    it(`rejects ${name} with a readable message`, async () => {
      const result = await startForesightAction({ ...validForm, ...change });
      assert.deepEqual(result, { ok: false, error: message });
    });
  }

  it("rejects a scene count that is not offered (boundary)", async () => {
    const result = await startForesightAction({ ...validForm, max_scenes: "4" as ScenarioFormValues["max_scenes"] });
    assert.equal(result.ok, false);
  });
});

describe("decideAction (invalid input, no model call)", () => {
  it("asks for a choice when none is picked and no own option is written (empty state)", async () => {
    const result = await decideAction({ ...validDecision, option_id: null, custom_choice: "" });
    assert.deepEqual(result, { ok: false, error: "Pick an option, or write your own, first." });
  });

  it("says the option is gone when the id is not on the table (error path)", async () => {
    const result = await decideAction({ ...validDecision, option_id: "Z" });
    assert.deepEqual(result, { ok: false, error: "That option is no longer on the table. Reload the scene." });
  });

  it("asks for reasoning when it is blank, even with spaces only (boundary)", async () => {
    const result = await decideAction({ ...validDecision, reasoning: "   " });
    assert.deepEqual(result, { ok: false, error: "Write your reasoning first" });
  });

  it("rejects a scene with no narrative (invalid input)", async () => {
    const result = await decideAction({ ...validDecision, scene_narrative: "" });
    assert.equal(result.ok, false);
  });
});

describe("reviewDraftAction (invalid input, no model call)", () => {
  it("asks for a choice before coaching a draft", async () => {
    const result = await reviewDraftAction({ ...validDecision, option_id: null, custom_choice: "" });
    assert.deepEqual(result, { ok: false, error: "Pick an option, or write your own, first." });
  });

  it("asks for reasoning before coaching a draft", async () => {
    const result = await reviewDraftAction({ ...validDecision, reasoning: "" });
    assert.deepEqual(result, { ok: false, error: "Write your reasoning first" });
  });
});

describe("reportAction (invalid input, no model call)", () => {
  it("refuses a report with no decisions (empty state)", async () => {
    const result = await reportAction({ theme: "risk management", custom_instructions: "", history: [] });
    assert.deepEqual(result, { ok: false, error: "No decisions to report on yet" });
  });

  it("refuses a report with a blank skill (invalid input)", async () => {
    const record = {
      scene_number: 1,
      choice_made: "A. Open a second ward",
      approach_type: "creative",
      scores: { foresight: 5, empathy: 5, creativity: 5, risk_awareness: 5, reasoning_quality: 5 },
      overall_score: 5,
      thinking_pattern: "",
      key_blind_spot: "",
    };
    const result = await reportAction({ theme: "", custom_instructions: "", history: [record] });
    assert.equal(result.ok, false);
  });
});
