// src/features/practice/bias-inoculator/lib/schema.test.ts
/**
 * Tests for the model output schema. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/practice/bias-inoculator/lib/schema.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { biasScenarioOutput } from "./schema";

const complete = {
  scenario_setup: "You are reviewing a trade. Which price do you anchor on?",
  intuitive_trap: "The first price you saw feels right.",
  rational_analysis: "Anchoring pulls estimates toward an arbitrary first number.",
  real_world_application: "Before estimating, write your own figure down first.",
};

test("output: a complete scenario is accepted (happy path)", () => {
  const parsed = biasScenarioOutput.parse(complete);
  assert.equal(parsed.intuitive_trap, complete.intuitive_trap);
});

test("output: a missing section is rejected, for every section (error path)", () => {
  for (const key of Object.keys(complete) as (keyof typeof complete)[]) {
    const partial: Partial<typeof complete> = { ...complete };
    delete partial[key];
    assert.equal(biasScenarioOutput.safeParse(partial).success, false, `missing ${key} should fail`);
  }
});

test("output: an empty response is rejected, not shown as an empty scenario (empty state)", () => {
  assert.equal(biasScenarioOutput.safeParse({}).success, false);
});
