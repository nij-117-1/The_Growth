/**
 * Tests for the Server Action result helpers. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/lib/action-result.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { GENERIC_ACTION_ERROR, UserFacingError, isNextControlFlow, safeAction, unwrapAction } from "./action-result";

/** Silences console.error while a task runs, because safeAction logs unexpected errors. */
async function quietly<T>(task: () => Promise<T>): Promise<T> {
  const original = console.error;
  console.error = () => {};
  try {
    return await task();
  } finally {
    console.error = original;
  }
}

test("safeAction returns ok with the data", async () => {
  const result = await safeAction(async () => 42);
  assert.deepEqual(result, { ok: true, data: 42 });
});

test("safeAction passes a UserFacingError message through", async () => {
  const result = await quietly(() =>
    safeAction(async () => {
      throw new UserFacingError("Topic is required.");
    }),
  );
  assert.deepEqual(result, { ok: false, error: "Topic is required." });
});

test("safeAction hides the message of a plain Error and uses the fallback", async () => {
  const result = await quietly(() =>
    safeAction(async () => {
      throw new Error("ECONNREFUSED 10.0.0.5:8080 key=sk-secret");
    }),
  );
  assert.deepEqual(result, { ok: false, error: GENERIC_ACTION_ERROR });
  assert.equal(JSON.stringify(result).includes("sk-secret"), false);
});

test("safeAction uses a custom fallback when one is given", async () => {
  const result = await quietly(() =>
    safeAction(
      async () => {
        throw new Error("boom");
      },
      "Could not save.",
    ),
  );
  assert.deepEqual(result, { ok: false, error: "Could not save." });
});

test("unwrapAction returns the data on success", () => {
  assert.equal(unwrapAction({ ok: true, data: "hello" }), "hello");
});

test("unwrapAction throws the error text on failure", () => {
  assert.throws(() => unwrapAction({ ok: false, error: "Add a model profile." }), {
    name: "Error",
    message: "Add a model profile.",
  });
});

test("safeAction rethrows Next redirect and not-found errors", async () => {
  const redirect = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/login;307;" });
  await assert.rejects(() => safeAction(async () => { throw redirect; }), (error) => error === redirect);
  const notFound = Object.assign(new Error("NEXT_NOT_FOUND"), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
  assert.equal(isNextControlFlow(notFound), true);
  assert.equal(isNextControlFlow(new Error("plain")), false);
});
