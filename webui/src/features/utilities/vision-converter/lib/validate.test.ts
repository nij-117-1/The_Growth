import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_INSTRUCTION, INSTRUCTION_MAX, instructionOrDefault, requireImage } from "./validate";

test("requireImage: returns the image when one is chosen", () => {
  const image = { mimeType: "image/jpeg", base64: "AAAA" };
  assert.deepEqual(requireImage(image), image);
});

test("requireImage: no image is an error with a plain message", () => {
  assert.throws(() => requireImage(null), { message: "Choose an image to convert first." });
});

test("instructionOrDefault: empty or blank input uses the default instruction", () => {
  for (const value of ["", "   ", "\n\t"]) {
    assert.equal(instructionOrDefault(value), DEFAULT_INSTRUCTION);
  }
});

test("instructionOrDefault: trims a real instruction", () => {
  assert.equal(instructionOrDefault("  Extract the table  "), "Extract the table");
});

test("instructionOrDefault: the limit boundary is accepted", () => {
  const atLimit = "a".repeat(INSTRUCTION_MAX);
  assert.equal(instructionOrDefault(atLimit), atLimit);
});

test("instructionOrDefault: one character over the limit is rejected", () => {
  assert.throws(
    () => instructionOrDefault("a".repeat(INSTRUCTION_MAX + 1)),
    { message: `Instruction must be ${INSTRUCTION_MAX} characters or fewer.` },
  );
});

test("instructionOrDefault: padding does not count towards the limit", () => {
  assert.equal(instructionOrDefault(`   ${"a".repeat(INSTRUCTION_MAX)}   `).length, INSTRUCTION_MAX);
});
