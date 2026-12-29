import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CommunicationScenarioSchema,
  EvaluateRequestSchema,
  RewriteRequestSchema,
  ScenarioFormSchema,
  ScenarioRequestSchema,
  RANDOM_CHOICE,
} from "./index";

const scenario = {
  id: "scenario-1",
  title: "Late delivery",
  situation: "A client at Example Co is waiting on a shipment.",
  characters: ["You (account lead)", "Priya (client)"],
  goal: "Own the delay and give a new date.",
  constraints: ["Under 60 seconds"],
  prompt_to_user: "What do you say?",
  ideal_length_seconds: 60,
  difficulty: "hard",
};

test("empty form: every field falls back to Random and empty text", () => {
  const form = ScenarioFormSchema.parse({});
  assert.deepEqual(form, {
    difficulty: RANDOM_CHOICE,
    category: RANDOM_CHOICE,
    audience: RANDOM_CHOICE,
    channel: RANDOM_CHOICE,
    tone: RANDOM_CHOICE,
    stakes: RANDOM_CHOICE,
    time_limit: RANDOM_CHOICE,
    user_context: "",
    real_situation: "",
  });
});

test("form text is trimmed", () => {
  const form = ScenarioFormSchema.parse({ category: "  Custom type  ", real_situation: "\n Call Priya \n" });
  assert.equal(form.category, "Custom type");
  assert.equal(form.real_situation, "Call Priya");
});

test("boundary: custom text up to 100 characters is accepted, 101 is rejected", () => {
  assert.equal(ScenarioFormSchema.parse({ audience: "a".repeat(100) }).audience.length, 100);
  assert.equal(ScenarioFormSchema.safeParse({ audience: "a".repeat(101) }).success, false);
});

test("boundary: a real situation up to 1000 characters is accepted, 1001 is rejected", () => {
  assert.equal(ScenarioFormSchema.safeParse({ real_situation: "a".repeat(1000) }).success, true);
  const tooLong = ScenarioFormSchema.safeParse({ real_situation: "a".repeat(1001) });
  assert.equal(tooLong.success, false);
  assert.match(tooLong.error?.issues[0]?.message ?? "", /1000 characters/);
});

test("user context is limited to 200 characters", () => {
  assert.equal(ScenarioFormSchema.safeParse({ user_context: "a".repeat(200) }).success, true);
  assert.equal(ScenarioFormSchema.safeParse({ user_context: "a".repeat(201) }).success, false);
});

test("server request: a time limit must be a positive whole number of seconds", () => {
  const base = { time_limit_seconds: 30 };
  assert.equal(ScenarioRequestSchema.safeParse(base).success, true);
  for (const bad of [0, -30, 12.5]) {
    assert.equal(ScenarioRequestSchema.safeParse({ time_limit_seconds: bad }).success, false, String(bad));
  }
});

test("server request: tone and stakes must be known values", () => {
  assert.equal(ScenarioRequestSchema.safeParse({ tone: "warm", stakes: "high" }).success, true);
  assert.equal(ScenarioRequestSchema.safeParse({ tone: "Other" }).success, false);
  assert.equal(ScenarioRequestSchema.safeParse({ stakes: "extreme" }).success, false);
});

test("scenario: id is required and the ideal length cannot be negative", () => {
  assert.equal(CommunicationScenarioSchema.safeParse(scenario).success, true);
  assert.equal(CommunicationScenarioSchema.safeParse({ ...scenario, id: "" }).success, false);
  assert.equal(CommunicationScenarioSchema.safeParse({ ...scenario, ideal_length_seconds: -1 }).success, false);
  assert.equal(CommunicationScenarioSchema.safeParse({ ...scenario, difficulty: "extreme" }).success, false);
});

test("evaluate request: an empty response is rejected", () => {
  assert.equal(EvaluateRequestSchema.safeParse({ scenario, user_response: "" }).success, false);
  assert.equal(EvaluateRequestSchema.safeParse({ scenario, user_response: "We ship Monday." }).success, true);
});

test("rewrite request: needs a response and the core message to keep", () => {
  const base = { scenario, user_response: "We ship Monday.", core_message: "Ships Monday." };
  assert.equal(RewriteRequestSchema.safeParse(base).success, true);
  assert.equal(RewriteRequestSchema.safeParse({ ...base, user_response: "" }).success, false);
  assert.equal(RewriteRequestSchema.safeParse({ scenario, user_response: "x" }).success, false);
});
