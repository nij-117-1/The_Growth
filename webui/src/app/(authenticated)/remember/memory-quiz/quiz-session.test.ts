/**
 * Tests the quiz tab counts from the shared memory-questions folder. The logic lives there, so the
 * test sits with the Memory Quiz route. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/app/(authenticated)/remember/memory-quiz/quiz-session.test.ts')"
 */
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { bumpQuizSession, EMPTY_SESSION, readQuizSession, resetQuizSession } from "@/features/learning/memory-questions/lib/quiz-session";

type Store = Map<string, string>;

function fakeWindow(store: Store, options: { readFails?: boolean; writeFails?: boolean } = {}) {
  return {
    sessionStorage: {
      getItem(key: string) {
        if (options.readFails) throw new Error("blocked");
        return store.get(key) ?? null;
      },
      setItem(key: string, value: string) {
        if (options.writeFails) throw new Error("full");
        store.set(key, value);
      },
    },
  };
}

const g = globalThis as unknown as { window?: unknown };

beforeEach(() => {
  g.window = undefined;
});

afterEach(() => {
  g.window = undefined;
});

test("counts one answer and keeps it for the next read (happy path)", () => {
  const store: Store = new Map();
  g.window = fakeWindow(store);
  bumpQuizSession("k", "knew");
  bumpQuizSession("k", "knew");
  bumpQuizSession("k", "missed");
  assert.deepEqual(readQuizSession("k"), { knew: 2, missed: 1, skipped: 0 });
});

test("a different subject key does not share the counts (skill rule)", () => {
  const store: Store = new Map();
  g.window = fakeWindow(store);
  bumpQuizSession("subject-a", "knew");
  assert.deepEqual(readQuizSession("subject-b"), EMPTY_SESSION);
});

test("nothing saved gives zero counts (empty state)", () => {
  g.window = fakeWindow(new Map());
  assert.deepEqual(readQuizSession("k"), EMPTY_SESSION);
});

test("blocked storage reads as zero, not an error (error path)", () => {
  g.window = fakeWindow(new Map(), { readFails: true });
  assert.deepEqual(readQuizSession("k"), EMPTY_SESSION);
});

test("a full store still returns the new totals for this visit (error path)", () => {
  g.window = fakeWindow(new Map(), { writeFails: true });
  assert.deepEqual(bumpQuizSession("k", "skipped"), { knew: 0, missed: 0, skipped: 1 });
});

test("reset clears the counts", () => {
  const store: Store = new Map();
  g.window = fakeWindow(store);
  bumpQuizSession("k", "knew");
  assert.deepEqual(resetQuizSession("k"), EMPTY_SESSION);
  assert.deepEqual(readQuizSession("k"), EMPTY_SESSION);
});
