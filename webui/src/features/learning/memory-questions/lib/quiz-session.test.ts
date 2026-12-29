/**
 * Run with: node /tmp/opencode/run-test.cjs src/features/learning/memory-questions/lib/quiz-session.test.ts (from webui/)
 *
 * Fakes window.sessionStorage on globalThis, so no browser is needed.
 */
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_SESSION,
  QUIZ_SESSION_KEY,
  bumpQuizSession,
  readQuizSession,
  resetQuizSession,
} from "./quiz-session";

const KEY = `${QUIZ_SESSION_KEY}:subject-a`;

type FakeStorage = { getItem(k: string): string | null; setItem(k: string, v: string): void };

/** A working sessionStorage stand-in backed by a Map. `set` seeds a raw value for a test. */
function fakeStorage(): FakeStorage & { set(k: string, v: string): void } {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
    set: (k, v) => {
      data.set(k, v);
    },
  };
}

function installWindow(sessionStorage: unknown): void {
  (globalThis as { window?: unknown }).window = { sessionStorage };
}

function blockedStorage(): FakeStorage {
  return {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
}

beforeEach(() => {
  installWindow(fakeStorage());
});

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

test("an empty tab starts at zero for every count", () => {
  assert.deepEqual(readQuizSession(KEY), EMPTY_SESSION);
});

test("each answer kind adds one and the totals are kept for the reload", () => {
  bumpQuizSession(KEY, "knew");
  bumpQuizSession(KEY, "knew");
  const after = bumpQuizSession(KEY, "missed");
  assert.deepEqual(after, { knew: 2, missed: 1, skipped: 0 });
  assert.deepEqual(readQuizSession(KEY), { knew: 2, missed: 1, skipped: 0 });
});

test("subject keys are kept apart", () => {
  bumpQuizSession(KEY, "skipped");
  assert.deepEqual(readQuizSession(`${QUIZ_SESSION_KEY}:subject-b`), EMPTY_SESSION);
});

test("reset clears the counts", () => {
  bumpQuizSession(KEY, "knew");
  assert.deepEqual(resetQuizSession(KEY), EMPTY_SESSION);
  assert.deepEqual(readQuizSession(KEY), EMPTY_SESSION);
});

test("stored values that are not whole non-negative numbers read as zero", () => {
  const cases: Array<[string, { knew: number; missed: number; skipped: number }]> = [
    [JSON.stringify({ knew: -1, missed: 1.5, skipped: "3" }), { knew: 0, missed: 0, skipped: 0 }],
    [JSON.stringify({ knew: 4 }), { knew: 4, missed: 0, skipped: 0 }],
    [JSON.stringify([1, 2, 3]), { knew: 0, missed: 0, skipped: 0 }],
    ["null", { knew: 0, missed: 0, skipped: 0 }],
    ["{ not json", { knew: 0, missed: 0, skipped: 0 }],
    ["", { knew: 0, missed: 0, skipped: 0 }],
  ];
  for (const [raw, expected] of cases) {
    const storage = fakeStorage();
    storage.set(KEY, raw);
    // A raw "" is stored as-is; readQuizSession treats it as absent.
    installWindow(storage);
    assert.deepEqual(readQuizSession(KEY), expected, `stored ${JSON.stringify(raw)}`);
  }
});

test("blocked storage degrades to zero and never throws", () => {
  installWindow(blockedStorage());
  assert.deepEqual(readQuizSession(KEY), EMPTY_SESSION);
  assert.deepEqual(bumpQuizSession(KEY, "knew"), { knew: 1, missed: 0, skipped: 0 }, "the count still shows for this visit");
  assert.deepEqual(resetQuizSession(KEY), EMPTY_SESSION);
});

test("without a window (server render) the counts are zero", () => {
  delete (globalThis as { window?: unknown }).window;
  assert.deepEqual(readQuizSession(KEY), EMPTY_SESSION);
});
