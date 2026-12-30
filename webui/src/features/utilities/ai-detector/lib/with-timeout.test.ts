import { test } from "node:test";
import assert from "node:assert/strict";
import { withTimeout } from "./with-timeout";

test("returns the work's value when it finishes in time", async () => {
  const value = await withTimeout(Promise.resolve("done"), 1000, () => "timed out");
  assert.equal(value, "done");
});

test("returns the timeout value when the work is still pending", async () => {
  const never = new Promise<string>(() => {});
  const value = await withTimeout(never, 10, () => "timed out");
  assert.equal(value, "timed out");
});

test("passes a rejection from the work straight through", async () => {
  const failing = Promise.reject(new Error("model down"));
  await assert.rejects(withTimeout(failing, 1000, () => "timed out"), /model down/);
});

test("the timer is cleared after the work finishes, so it does not keep the process alive", async () => {
  const started = Date.now();
  await withTimeout(Promise.resolve(1), 60_000, () => 0);
  assert.ok(Date.now() - started < 5000);
});
