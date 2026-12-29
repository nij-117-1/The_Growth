// src/features/practice/observation-trainer/actions/coach.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { coachReplyAction, startCoachAction } from "./coach";

const groundTruth = {
  detailed_description: "A stall with green awnings.",
  key_elements: ["stall"],
  subtle_details: ["a dropped glove"],
};

const validReply = {
  training_scenario: "Market walk",
  ground_truth: groundTruth,
  history: [],
  user_message: "I saw a stall.",
};

// Input checks run before the AI settings are read, so these need no model or network.
describe("startCoachAction input checks", () => {
  it("rejects a non-upload image (error path)", async () => {
    const result = await startCoachAction({ image: "https://example.com/a.jpg", training_scenario: "Market walk" });
    assert.deepEqual(result, { ok: false, error: "Upload the image as a file (PNG, JPEG, or similar)." });
  });

  it("rejects a blank scenario (error path)", async () => {
    const result = await startCoachAction({ image: "data:image/png;base64,AAEC", training_scenario: "   " });
    assert.deepEqual(result, { ok: false, error: "Invalid coaching request" });
  });
});

describe("coachReplyAction input checks", () => {
  it("rejects an empty learner message (error path)", async () => {
    const result = await coachReplyAction({ ...validReply, user_message: "   " });
    assert.deepEqual(result, { ok: false, error: "Invalid coaching request" });
  });

  it("rejects a history longer than 60 turns (boundary)", async () => {
    const history = Array.from({ length: 61 }, (_, i) => ({ role: "user" as const, text: `turn ${i}` }));
    const result = await coachReplyAction({ ...validReply, history });
    assert.deepEqual(result, { ok: false, error: "Invalid coaching request" });
  });

  it("rejects a message role other than user or coach", async () => {
    const history = [{ role: "system", text: "hi" }] as unknown as never;
    const result = await coachReplyAction({ ...validReply, history });
    assert.deepEqual(result, { ok: false, error: "Invalid coaching request" });
  });
});
