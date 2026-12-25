/**
 * Tests for the sliding-window rate limiter. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/ai/lib/rate-limit.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRateLimiter } from "./rate-limit";

/** A clock the test moves by hand. */
function fakeClock(start = 0) {
  let t = start;
  return {
    now: () => t,
    advance: (ms: number) => {
      t += ms;
    },
  };
}

test("calls under the limit pass", () => {
  const clock = fakeClock();
  const limiter = createRateLimiter({ limit: 3, windowMs: 1000, now: clock.now });
  assert.equal(limiter.take("alice"), true);
  assert.equal(limiter.take("alice"), true);
  assert.equal(limiter.take("alice"), true);
});

test("a call over the limit is refused", () => {
  const clock = fakeClock();
  const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: clock.now });
  assert.equal(limiter.take("alice"), true);
  assert.equal(limiter.take("alice"), true);
  assert.equal(limiter.take("alice"), false);
  assert.equal(limiter.take("alice"), false);
});

test("refused calls are not recorded, so waiting is enough to recover", () => {
  const clock = fakeClock();
  const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: clock.now });
  assert.equal(limiter.take("alice"), true);
  clock.advance(500);
  assert.equal(limiter.take("alice"), false);
  clock.advance(500);
  // The first call is exactly windowMs old now, so it has left the window.
  assert.equal(limiter.take("alice"), true);
});

test("the window slides: calls are allowed again after windowMs", () => {
  const clock = fakeClock();
  const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: clock.now });
  assert.equal(limiter.take("alice"), true); // t=0
  clock.advance(400);
  assert.equal(limiter.take("alice"), true); // t=400
  clock.advance(400);
  assert.equal(limiter.take("alice"), false); // t=800, both calls still inside the window
  clock.advance(200);
  // t=1000: the call at t=0 has left the window, the call at t=400 has not.
  assert.equal(limiter.take("alice"), true);
  assert.equal(limiter.take("alice"), false);
  clock.advance(1000);
  assert.equal(limiter.take("alice"), true);
});

test("keys are independent", () => {
  const clock = fakeClock();
  const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: clock.now });
  assert.equal(limiter.take("alice"), true);
  assert.equal(limiter.take("alice"), false);
  assert.equal(limiter.take("bob"), true);
  assert.equal(limiter.take("bob"), false);
});

test("keys with no recent calls are pruned", () => {
  const clock = fakeClock();
  const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: clock.now });
  limiter.take("alice");
  limiter.take("bob");
  limiter.take("carol");
  assert.equal(limiter.size(), 3);

  // Long after the window, the next call sweeps the old keys away and only its own key remains.
  clock.advance(5000);
  assert.equal(limiter.take("dave"), true);
  assert.equal(limiter.size(), 1);
});

test("a key with recent calls is kept by the sweep", () => {
  const clock = fakeClock();
  const limiter = createRateLimiter({ limit: 5, windowMs: 1000, now: clock.now });
  limiter.take("old");
  clock.advance(1200);
  limiter.take("recent");
  // The sweep runs on this call. "old" is outside the window and goes; "recent" stays.
  limiter.take("third");
  assert.equal(limiter.size(), 2);
});

test("invalid options are rejected", () => {
  assert.throws(() => createRateLimiter({ limit: 0, windowMs: 1000 }), RangeError);
  assert.throws(() => createRateLimiter({ limit: 1.5, windowMs: 1000 }), RangeError);
  assert.throws(() => createRateLimiter({ limit: 1, windowMs: 0 }), RangeError);
});
