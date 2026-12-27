// src/features/practice/battleground/types/schema.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BattleStartFormSchema, RANDOM_CHOICE } from "./index";

const VALID = {
  name: "",
  expertise: "Maritime logistics",
  preferred_style: RANDOM_CHOICE,
  background: "",
  topic: "Drone swarm attack on a port",
  difficulty: RANDOM_CHOICE,
  custom_notes: "",
};

describe("BattleStartFormSchema", () => {
  it("accepts a complete setup (happy path)", () => {
    assert.equal(BattleStartFormSchema.safeParse(VALID).success, true);
  });

  it("rejects an empty expertise with the page's message (error path)", () => {
    const result = BattleStartFormSchema.safeParse({ ...VALID, expertise: "   " });
    assert.equal(result.success, false);
    if (!result.success) {
      assert.equal(result.error.issues[0]?.message, "Pick or type your expertise");
    }
  });

  it("rejects an empty battleground domain (empty state of the topic field)", () => {
    const result = BattleStartFormSchema.safeParse({ ...VALID, topic: "" });
    assert.equal(result.success, false);
    if (!result.success) {
      assert.equal(result.error.issues[0]?.message, "Pick or type a battleground domain");
    }
  });

  it("rejects a callsign over 100 characters", () => {
    assert.equal(BattleStartFormSchema.safeParse({ ...VALID, name: "x".repeat(101) }).success, false);
  });
});
