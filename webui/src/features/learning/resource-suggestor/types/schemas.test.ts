// src/features/learning/resource-suggestor/types/schemas.test.ts
/** Tests for the Resource Suggestor form and response schemas. Run through /tmp/opencode/run-test.cjs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ResourceSuggestorFormSchema,
  ResourceSuggestorRequestSchema,
  ResourceSuggestorResponseSchema,
  RefinementIdSchema,
} from "./index";

const validForm = {
  background_subject: "Nursing (example learner)",
  target_topic: "Data analysis with Python",
};

test("a minimal form gets the defaults: any format, no extra preferences, web search", () => {
  const parsed = ResourceSuggestorFormSchema.parse(validForm);
  assert.equal(parsed.preferred_format, "any");
  assert.equal(parsed.additional_preferences, "");
  assert.equal(parsed.search_mode, "web");
});

test("text fields are trimmed before they are checked and stored", () => {
  const parsed = ResourceSuggestorFormSchema.parse({
    background_subject: "  Accounting  ",
    target_topic: "\tSQL\n",
    preferred_format: " books ",
  });
  assert.equal(parsed.background_subject, "Accounting");
  assert.equal(parsed.target_topic, "SQL");
  assert.equal(parsed.preferred_format, "books");
});

const requiredCases: Array<{ name: string; input: Record<string, unknown>; message: string }> = [
  { name: "empty background subject", input: { ...validForm, background_subject: "" }, message: "Background subject is required" },
  { name: "background subject of spaces only", input: { ...validForm, background_subject: "   " }, message: "Background subject is required" },
  { name: "empty target topic", input: { ...validForm, target_topic: "" }, message: "Target topic is required" },
];

test("form rejects a missing target topic and names that field", () => {
  const result = ResourceSuggestorFormSchema.safeParse({ background_subject: "Nursing" });
  assert.equal(result.success, false);
  if (!result.success) assert.equal(result.error.issues[0].path[0], "target_topic");
});

for (const c of requiredCases) {
  test(`form rejects ${c.name}`, () => {
    const result = ResourceSuggestorFormSchema.safeParse(c.input);
    assert.equal(result.success, false);
    if (!result.success) {
      assert.ok(
        result.error.issues.some((i) => i.message.includes(c.message)),
        `expected a message containing "${c.message}", got ${JSON.stringify(result.error.issues.map((i) => i.message))}`,
      );
    }
  });
}

const boundaryCases: Array<{ name: string; input: Record<string, unknown>; ok: boolean }> = [
  { name: "background subject at 500 characters is accepted", input: { ...validForm, background_subject: "a".repeat(500) }, ok: true },
  { name: "background subject at 501 characters is rejected", input: { ...validForm, background_subject: "a".repeat(501) }, ok: false },
  { name: "target topic at 500 characters is accepted", input: { ...validForm, target_topic: "b".repeat(500) }, ok: true },
  { name: "target topic at 501 characters is rejected", input: { ...validForm, target_topic: "b".repeat(501) }, ok: false },
  { name: "preferred format at 100 characters is accepted", input: { ...validForm, preferred_format: "f".repeat(100) }, ok: true },
  { name: "preferred format at 101 characters is rejected", input: { ...validForm, preferred_format: "f".repeat(101) }, ok: false },
  { name: "additional preferences at 1000 characters is accepted", input: { ...validForm, additional_preferences: "p".repeat(1000) }, ok: true },
  { name: "additional preferences at 1001 characters is rejected", input: { ...validForm, additional_preferences: "p".repeat(1001) }, ok: false },
  { name: "search mode llm is accepted", input: { ...validForm, search_mode: "llm" }, ok: true },
  { name: "search mode web is accepted", input: { ...validForm, search_mode: "web" }, ok: true },
  { name: "unknown search mode is rejected", input: { ...validForm, search_mode: "both" }, ok: false },
];

for (const c of boundaryCases) {
  test(`form boundary: ${c.name}`, () => {
    assert.equal(ResourceSuggestorFormSchema.safeParse(c.input).success, c.ok);
  });
}

test("request schema needs a non-empty subject and topic after trimming", () => {
  assert.equal(ResourceSuggestorRequestSchema.safeParse({ background_subject: " ", target_topic: "SQL" }).success, false);
  assert.equal(ResourceSuggestorRequestSchema.safeParse({ background_subject: "Accounting", target_topic: " " }).success, false);
  assert.equal(
    ResourceSuggestorRequestSchema.safeParse({ background_subject: "Accounting", target_topic: "SQL" }).success,
    true,
  );
});

test("refinement ids accept only the three known controls", () => {
  for (const id of ["more_videos", "more_free", "shorter_path"]) {
    assert.equal(RefinementIdSchema.safeParse(id).success, true, id);
  }
  for (const id of ["", "MORE_VIDEOS", "more_videos ", "delete_all"]) {
    assert.equal(RefinementIdSchema.safeParse(id).success, false, JSON.stringify(id));
  }
});

test("an older saved result with no resources list still loads, with an empty list", () => {
  const parsed = ResourceSuggestorResponseSchema.parse({
    learning_path_summary: "Start with basics.",
    next_steps: "Practise weekly.",
    status: "success",
  });
  assert.deepEqual(parsed.recommended_resources, []);
  assert.equal(parsed.search_mode, undefined);
  assert.equal(parsed.sources, undefined);
});

test("a result with an unknown search mode is rejected rather than shown as web or AI", () => {
  const result = ResourceSuggestorResponseSchema.safeParse({
    learning_path_summary: "x",
    next_steps: "y",
    status: "success",
    search_mode: "hybrid",
  });
  assert.equal(result.success, false);
});

test("a resource without its saved or done flags still loads, with the flags left unset", () => {
  const parsed = ResourceSuggestorResponseSchema.parse({
    learning_path_summary: "x",
    next_steps: "y",
    status: "success",
    recommended_resources: [
      {
        title: "Intro to SQL (example)",
        type: "online_course",
        author_or_creator: "Unknown",
        description: "Basics.",
        difficulty_level: "beginner",
        estimated_time: "4 hours",
        why_recommended: "Fits the goal.",
        prerequisite_knowledge: "None.",
        access_info: "free, opens in the browser",
      },
    ],
  });
  assert.equal(parsed.recommended_resources[0].saved, undefined);
  assert.equal(parsed.recommended_resources[0].done, undefined);
});
