// src/features/practice/observation-trainer/actions/train.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { trainObservationAction } from "./train";

const validRequest = {
  image: "data:image/png;base64,AAEC",
  user_observations: "A red door and a bicycle.",
  training_scenario: "Safety inspection",
  reveal_hidden: true,
};

// These cases fail on input checks before any AI call, so no model or network is used.
describe("trainObservationAction input checks", () => {
  it("rejects a request with no observations (error path)", async () => {
    const result = await trainObservationAction({ ...validRequest, user_observations: "" });
    assert.deepEqual(result, { ok: false, error: "Invalid training request" });
  });

  it("rejects a request with no training scenario", async () => {
    const result = await trainObservationAction({ ...validRequest, training_scenario: "" });
    assert.deepEqual(result, { ok: false, error: "Invalid training request" });
  });

  it("rejects an image that is not an uploaded data URL", async () => {
    const result = await trainObservationAction({ ...validRequest, image: "https://example.com/a.jpg" });
    assert.deepEqual(result, { ok: false, error: "Upload the image as a file (PNG, JPEG, or similar)." });
  });
});
