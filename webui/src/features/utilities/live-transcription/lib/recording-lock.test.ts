import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { acquireRecordingLock } from "./recording-lock";

// Node has no Web Locks, so each test installs the navigator it needs and removes it afterwards.
const setNavigator = (value: unknown) =>
  Object.defineProperty(globalThis, "navigator", { value, configurable: true, writable: true });

afterEach(() => {
  delete (globalThis as { navigator?: unknown }).navigator;
});

test("no Web Locks (insecure context): recording is still allowed", async () => {
  setNavigator({});
  const release = await acquireRecordingLock();
  assert.equal(typeof release, "function");
  release?.();
});

test("happy path: the lock is free, so this tab gets a release function", async () => {
  let requested = "";
  setNavigator({
    locks: {
      request: (name: string, options: { ifAvailable: boolean }, callback: (lock: object | null) => unknown) => {
        requested = name;
        assert.equal(options.ifAvailable, true, "does not wait for another tab");
        return Promise.resolve(callback({ name }));
      },
    },
  });
  const release = await acquireRecordingLock();
  assert.equal(requested, "live-transcription-recording");
  assert.equal(typeof release, "function");
  release?.();
});

test("error path: another tab holds the lock, so recording is refused (null)", async () => {
  setNavigator({
    locks: {
      request: (_name: string, _options: unknown, callback: (lock: object | null) => unknown) =>
        Promise.resolve(callback(null)),
    },
  });
  assert.equal(await acquireRecordingLock(), null);
});
