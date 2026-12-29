// src/features/practice/observation-trainer/lib/vision.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { UserFacingError } from "@/lib/action-result";
import { parseImage } from "./vision";

describe("parseImage", () => {
  it("splits a PNG data URL into its type and base64 body (happy path)", () => {
    assert.deepEqual(parseImage("data:image/png;base64,AAEC"), { mimeType: "image/png", base64: "AAEC" });
  });

  it("removes whitespace from the base64 body and trims the outer text", () => {
    assert.deepEqual(parseImage("  data:image/jpeg;base64,AA\nEC  "), { mimeType: "image/jpeg", base64: "AAEC" });
  });

  const rejected = [
    ["an https link", "https://example.com/photo.jpg"],
    ["a non-image data URL", "data:text/plain;base64,AAEC"],
    ["a data URL with no body separator", "data:image/png,AAEC"],
    ["an empty string", ""],
  ];
  for (const [label, value] of rejected) {
    it(`refuses ${label} with a message asking for a file upload`, () => {
      assert.throws(
        () => parseImage(value),
        (error: unknown) =>
          error instanceof UserFacingError && error.message === "Upload the image as a file (PNG, JPEG, or similar).",
      );
    });
  }
});
