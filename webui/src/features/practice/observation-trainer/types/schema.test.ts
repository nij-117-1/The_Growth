// src/features/practice/observation-trainer/types/schema.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import { TrainFormSchema } from "./index";

describe("TrainFormSchema", () => {
  it("fills the defaults for a minimal form (happy path)", () => {
    const parsed = TrainFormSchema.parse({ training_scenario: "Safety inspection" });
    assert.equal(parsed.reveal_hidden, true);
    assert.equal(parsed.look_seconds, 0);
    assert.equal(parsed.user_observations, "");
  });

  it("requires a training scenario (error path)", () => {
    const result = TrainFormSchema.safeParse({ training_scenario: "   " });
    assert.equal(result.success, false);
    if (!result.success) {
      assert.equal(result.error.issues[0]?.message, "Training scenario is required");
    }
  });

  it("keeps the look time within 0 to 300 seconds", () => {
    assert.equal(TrainFormSchema.safeParse({ training_scenario: "x", look_seconds: 301 }).success, false);
    assert.equal(TrainFormSchema.safeParse({ training_scenario: "x", look_seconds: 60 }).success, true);
  });
});

describe("skill scope (saved sessions stay with their skill)", () => {
  it("shows a saved session only under the skill it was saved with", () => {
    const savedUnderA = { masterSubjectId: "skill-a" };
    assert.equal(inMasterSubjectScope(savedUnderA, { activeId: "skill-a", legacyId: "skill-a" }), true);
    assert.equal(inMasterSubjectScope(savedUnderA, { activeId: "skill-b", legacyId: "skill-a" }), false);
  });
});
