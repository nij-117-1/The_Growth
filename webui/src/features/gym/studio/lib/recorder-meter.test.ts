/** Checks the recorder's level meter, time display and quiet-input rule. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatElapsed, inputLevel, silentSoFar } from "./recorder-meter";

describe("recorder: input level", () => {
  it("is zero for silence and for no samples", () => {
    assert.equal(inputLevel(new Float32Array(256)), 0);
    assert.equal(inputLevel([]), 0);
  });

  it("never goes above 1, even for a clipped signal", () => {
    assert.equal(inputLevel(new Float32Array(256).fill(1)), 1);
  });

  it("grows with loudness, so a sung line shows on the bar", () => {
    const quiet = inputLevel(new Float32Array(256).fill(0.02));
    const loud = inputLevel(new Float32Array(256).fill(0.2));
    assert.ok(quiet > 0 && quiet < loud && loud < 1);
  });
});

describe("recorder: elapsed time", () => {
  it("shows m:ss", () => {
    assert.equal(formatElapsed(0), "0:00");
    assert.equal(formatElapsed(59.9), "0:59");
    assert.equal(formatElapsed(75), "1:15");
    assert.equal(formatElapsed(180), "3:00");
  });

  it("clamps negative values to zero", () => {
    assert.equal(formatElapsed(-3), "0:00");
  });
});

describe("recorder: quiet input", () => {
  it("does not warn in the first few seconds", () => {
    assert.equal(silentSoFar(0, 4), false);
  });

  it("warns when the take is past 5 seconds and nothing above silence was heard", () => {
    assert.equal(silentSoFar(0, 5), true);
    assert.equal(silentSoFar(0.005, 12), true);
  });

  it("does not warn once any sound was heard", () => {
    assert.equal(silentSoFar(0.3, 10), false);
  });
});
