// src/features/learning/motivation/types/index.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MotivationQuoteFormSchema,
  MotivationRequestSchema,
  MotivationResponseSchema,
  ReflectionFormSchema,
  ReflectionResponseSchema,
} from "./index";

const llmBase = {
  quote_source: "llm",
  seed_topic: "Resilience",
  quote_type: "stoic",
  user_feeling: "Tired but determined",
  api_keyword: "",
  api_author: "",
};

test("quote form: a complete AI request is valid and its text is trimmed", () => {
  const parsed = MotivationQuoteFormSchema.parse({ ...llmBase, seed_topic: "  Courage  ", user_feeling: " Bored " });
  assert.equal(parsed.seed_topic, "Courage");
  assert.equal(parsed.user_feeling, "Bored");
});

test("quote form: the AI fields are required for the llm source, with one message each", () => {
  const cases: Array<[field: string, message: string]> = [
    ["seed_topic", "Seed topic is required"],
    ["quote_type", "Quote style is required"],
    ["user_feeling", "How you feel is required"],
  ];
  for (const [field, message] of cases) {
    const result = MotivationQuoteFormSchema.safeParse({ ...llmBase, [field]: "   " });
    assert.equal(result.success, false, `${field} blank should fail`);
    const issue = result.error?.issues.find((i) => i.path[0] === field);
    assert.equal(issue?.message, message);
  }
});

test("quote form: the Quote API source does not need the AI fields", () => {
  const result = MotivationQuoteFormSchema.safeParse({
    quote_source: "api",
    seed_topic: "",
    quote_type: "",
    user_feeling: "",
    api_keyword: "focus",
    api_author: "",
  });
  assert.equal(result.success, true);
});

test("quote form: an unknown source falls back to llm, so the AI fields are still enforced", () => {
  const parsed = MotivationQuoteFormSchema.safeParse({ ...llmBase, quote_source: "bogus", user_feeling: "" });
  assert.equal(parsed.success, false);
  const ok = MotivationQuoteFormSchema.parse({ ...llmBase, quote_source: "bogus" });
  assert.equal(ok.quote_source, "llm");
});

test("quote form: an over-long API filter is cleared instead of blocking the request (boundary)", () => {
  const longWord = "x".repeat(101);
  const parsed = MotivationQuoteFormSchema.parse({ ...llmBase, api_keyword: longWord, api_author: "a".repeat(100) });
  assert.equal(parsed.api_keyword, "");
  assert.equal(parsed.api_author.length, 100, "exactly 100 characters is allowed");
});

test("quote form: an over-long seed topic is rejected (boundary 200)", () => {
  assert.equal(MotivationQuoteFormSchema.safeParse({ ...llmBase, seed_topic: "a".repeat(200) }).success, true);
  assert.equal(MotivationQuoteFormSchema.safeParse({ ...llmBase, seed_topic: "a".repeat(201) }).success, false);
});

test("request schema: the resolved request needs non-empty fields", () => {
  assert.equal(MotivationRequestSchema.safeParse({ seed_topic: "", quote_type: "stoic", user_feeling: "x" }).success, false);
  assert.equal(MotivationRequestSchema.safeParse({ seed_topic: "Focus", quote_type: "stoic", user_feeling: "x" }).success, true);
});

test("saved quote written before source/seed/style existed still loads", () => {
  const legacy = { quote: "Keep going", author_persona: "The Path", actionable_insight: "Stand up" };
  const parsed = MotivationResponseSchema.parse(legacy);
  assert.equal(parsed.source, undefined);
  assert.equal(parsed.seed_topic, undefined);
});

test("reflection form: blank mood or goal is rejected with the field message", () => {
  const blankMood = ReflectionFormSchema.safeParse({ current_mood: "  ", goal_alignment: "Focus", recent_patterns: "" });
  assert.equal(blankMood.success, false);
  assert.equal(blankMood.error?.issues[0]?.message, "Your current mood is required");

  const blankGoal = ReflectionFormSchema.safeParse({ current_mood: "Bored", goal_alignment: "", recent_patterns: "" });
  assert.equal(blankGoal.success, false);
  assert.equal(blankGoal.error?.issues[0]?.message, "Goal or value is required");
});

test("reflection form: recent patterns are optional and default to empty", () => {
  const parsed = ReflectionFormSchema.parse({ current_mood: "Bored", goal_alignment: "Focus" });
  assert.equal(parsed.recent_patterns, "");
});

test("reflection form: recent patterns over 1000 characters is rejected (boundary)", () => {
  const base = { current_mood: "Bored", goal_alignment: "Focus" };
  assert.equal(ReflectionFormSchema.safeParse({ ...base, recent_patterns: "p".repeat(1000) }).success, true);
  assert.equal(ReflectionFormSchema.safeParse({ ...base, recent_patterns: "p".repeat(1001) }).success, false);
});

test("reflection response: missing prompts default to an empty list, and answers are optional", () => {
  const parsed = ReflectionResponseSchema.parse({ perspective_shift: "What if you tried once?" });
  assert.deepEqual(parsed.prompts, []);
  assert.equal(parsed.answers, undefined);
});
