// src/features/tools/reminders/lib/alerts.test.ts
/**
 * Tests for "alert once" bookkeeping. The browser APIs are replaced with small in-memory fakes
 * (window, localStorage) so the claim rules run under node:test. Times are fixed numbers.
 */
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { claimAlert, readFired } from "./alerts";

const DAY = 24 * 60 * 60_000;
const T0 = Date.UTC(2026, 11, 28, 9, 0);

const g = globalThis as unknown as Record<string, unknown>;
const saved = { window: g.window, navigator: g.navigator };

function installFakes(stored: Record<string, string> = {}) {
  const storage = new Map<string, string>(Object.entries(stored));
  g.window = {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
    },
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  };
  // No Web Locks in this fake, so claimAlert takes its single-tab path.
  Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true, writable: true });
  return storage;
}

beforeEach(() => installFakes());

afterEach(() => {
  g.window = saved.window;
  Object.defineProperty(globalThis, "navigator", { value: saved.navigator, configurable: true, writable: true });
});

test("empty state: nothing has fired yet", () => {
  assert.deepEqual(readFired(), {});
});

test("a damaged saved value reads as nothing fired", () => {
  installFakes({ "tools-alerts-fired-v1": "{not json" });
  assert.deepEqual(readFired(), {});
  installFakes({ "tools-alerts-fired-v1": "[1,2]" });
  assert.deepEqual(readFired(), {});
});

test("the first claim alerts once and records the time", async () => {
  const calls: number[] = [];
  await claimAlert("rem-1", T0, (previous) => calls.push(previous));
  assert.deepEqual(calls, [0]);
  assert.deepEqual(readFired(), { "rem-1": T0 });
});

test("the same time is not alerted again, a later time is", async () => {
  const calls: number[] = [];
  const alert = (previous: number) => calls.push(previous);
  await claimAlert("rem-1", T0, alert);
  await claimAlert("rem-1", T0, alert);
  await claimAlert("rem-1", T0 - 60_000, alert);
  assert.deepEqual(calls, [0]);
  await claimAlert("rem-1", T0 + 60_000, alert);
  assert.deepEqual(calls, [0, T0]);
  assert.deepEqual(readFired(), { "rem-1": T0 + 60_000 });
});

test("different reminders are tracked separately", async () => {
  const calls: string[] = [];
  await claimAlert("rem-1", T0, () => calls.push("one"));
  await claimAlert("rem-2", T0, () => calls.push("two"));
  assert.deepEqual(calls, ["one", "two"]);
});

test("old entries are pruned after eight days", async () => {
  installFakes({ "tools-alerts-fired-v1": JSON.stringify({ old: T0 - 9 * DAY, recent: T0 - DAY }) });
  await claimAlert("new", T0, () => {});
  assert.deepEqual(Object.keys(readFired()).sort(), ["new", "recent"]);
});

test("a storage failure still alerts in this tab", async () => {
  g.window = {
    localStorage: {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    },
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  };
  const calls: number[] = [];
  await claimAlert("rem-1", T0, (previous) => calls.push(previous));
  assert.deepEqual(calls, [0]);
});
