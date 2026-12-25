/**
 * Attempt limiter rules. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/auth/lib/throttle.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createLimiter } from "./throttle";

test("blocks a key after max hits", () => {
  const limiter = createLimiter(3, 1000);
  assert.equal(limiter.hit("a", 0), 2);
  assert.equal(limiter.hit("a", 0), 1);
  assert.equal(limiter.retryAfter("a", 0), 0);
  assert.equal(limiter.hit("a", 0), 0);
  assert.ok(limiter.retryAfter("a", 0) > 0);
});

test("retryAfter returns whole seconds until the window ends", () => {
  const limiter = createLimiter(2, 60_000);
  limiter.hit("a", 0);
  limiter.hit("a", 0);
  assert.equal(limiter.retryAfter("a", 10_000), 50);
  assert.equal(limiter.retryAfter("a", 10_500), 50);
  assert.equal(limiter.retryAfter("a", 59_000), 1);
});

test("the block ends when the window expires", () => {
  const limiter = createLimiter(2, 60_000);
  limiter.hit("a", 0);
  limiter.hit("a", 0);
  assert.ok(limiter.retryAfter("a", 59_999) > 0);
  assert.equal(limiter.retryAfter("a", 60_000), 0);
  assert.equal(limiter.hit("a", 60_000), 1);
});

test("reset clears a blocked key", () => {
  const limiter = createLimiter(1, 1000);
  limiter.hit("a", 0);
  assert.ok(limiter.retryAfter("a", 0) > 0);
  limiter.reset("a");
  assert.equal(limiter.retryAfter("a", 0), 0);
});

test("keys are counted independently", () => {
  const limiter = createLimiter(2, 1000);
  limiter.hit("a", 0);
  limiter.hit("a", 0);
  assert.ok(limiter.retryAfter("a", 0) > 0);
  assert.equal(limiter.retryAfter("b", 0), 0);
  assert.equal(limiter.hit("b", 0), 1);
});
