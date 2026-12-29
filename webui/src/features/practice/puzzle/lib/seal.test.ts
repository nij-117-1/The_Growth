// Checks that puzzle solutions are sealed for the browser and opened only with the right key.
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { openSolution, sealSolution } from "./seal";
import { UserFacingError } from "@/lib/action-result";

const ORIGINAL_KEY = process.env.AI_ENCRYPTION_KEY;

function useKey(key: string | undefined): void {
  if (key === undefined) delete process.env.AI_ENCRYPTION_KEY;
  else process.env.AI_ENCRYPTION_KEY = key;
}

afterEach(() => useKey(ORIGINAL_KEY));

test("round trip: an opened solution equals the sealed one", () => {
  useKey("test-key-one");
  const solution = "**Answer:** Lighthouse\n1. The keeper lights it at dusk.";
  assert.equal(openSolution(sealSolution(solution)), solution);
});

test("round trip keeps unicode text intact", () => {
  useKey("test-key-one");
  const solution = "Réponse : café — 日本語 ✓";
  assert.equal(openSolution(sealSolution(solution)), solution);
});

test("the sealed token does not contain the plaintext", () => {
  useKey("test-key-one");
  const sealed = sealSolution("Lighthouse");
  assert.equal(sealed.includes("Lighthouse"), false);
});

test("sealing the same text twice gives different tokens (random IV)", () => {
  useKey("test-key-one");
  assert.notEqual(sealSolution("same"), sealSolution("same"));
});

test("a token sealed under another key cannot be opened", () => {
  useKey("key-a");
  const sealed = sealSolution("secret answer");
  useKey("key-b");
  assert.throws(() => openSolution(sealed), UserFacingError);
});

test("a tampered token cannot be opened", () => {
  useKey("test-key-one");
  const sealed = sealSolution("secret answer");
  const bytes = Buffer.from(sealed, "base64");
  bytes[bytes.length - 1] ^= 0x01;
  assert.throws(() => openSolution(bytes.toString("base64")), UserFacingError);
});

test("an empty or garbage token gives the readable 'no longer be checked' message", () => {
  useKey("test-key-one");
  for (const token of ["", "not-a-real-token", "AAAA"]) {
    assert.throws(
      () => openSolution(token),
      (error: unknown) =>
        error instanceof UserFacingError &&
        error.message === "This puzzle can no longer be checked. Generate a new puzzle to keep going.",
    );
  }
});

test("sealing without AI_ENCRYPTION_KEY throws, and opening then gives the readable message", () => {
  useKey("test-key-one");
  const sealed = sealSolution("x");
  useKey(undefined);
  assert.throws(() => sealSolution("x"), /AI_ENCRYPTION_KEY is not set/);
  assert.throws(() => openSolution(sealed), UserFacingError);
});
