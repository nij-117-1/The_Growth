/**
 * Tests for the cookbook server actions: each user sees and deletes only their own dishes, the
 * MAX_DISHES cap, and invalid input is refused before anything is written.
 * The signed-in user comes from the session cookie, so the identity lookup is stubbed (same pattern as
 * learning-tasks/actions.test.ts). Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/tools/recipe-finder/cookbook/actions.test.ts
 */
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { MAX_DISHES, type DishInput } from "./dish";

let signedInAs = "cook-alice";

let actions: typeof import("./actions");
before(async () => {
  const guard = (await import("@/features/identity/lib/auth-guard")) as unknown as { validateIdentity: unknown };
  guard.validateIdentity = async () => ({ username: signedInAs, email: "", groups: [], mustChangePassword: false });
  actions = await import("./actions");
});

function dish(overrides: Partial<DishInput> = {}): DishInput {
  return {
    name: "Spinach omelette",
    total_time: "10 minutes",
    steps: ["Whisk the eggs"],
    result: "great",
    note: "",
    photo: "",
    ...overrides,
  };
}

test("empty state: a new user has no dishes", async () => {
  signedInAs = "cook-empty";
  assert.deepEqual(await actions.listDishesAction(), []);
});

test("happy path: a saved dish is listed for its owner, newest first, with an id and day", async () => {
  signedInAs = "cook-happy";
  assert.deepEqual(await actions.saveDishAction(dish({ name: "First" })), { ok: true });
  assert.deepEqual(await actions.saveDishAction(dish({ name: "Second" })), { ok: true });
  const list = await actions.listDishesAction();
  assert.deepEqual(list.map((d) => d.name), ["Second", "First"]);
  for (const d of list) {
    assert.match(d.id, /^[0-9a-f-]{36}$/);
    assert.match(d.day, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test("owner scoping: one user's dishes are not visible to another user", async () => {
  signedInAs = "cook-owner";
  await actions.saveDishAction(dish({ name: "Private stew" }));
  signedInAs = "cook-other";
  assert.deepEqual(await actions.listDishesAction(), []);
});

test("owner scoping: a user cannot delete another user's dish by its id", async () => {
  signedInAs = "cook-owner-2";
  await actions.saveDishAction(dish({ name: "Keep me" }));
  const [mine] = await actions.listDishesAction();

  signedInAs = "cook-intruder";
  assert.deepEqual(await actions.deleteDishAction(mine.id), { ok: true });

  signedInAs = "cook-owner-2";
  assert.deepEqual((await actions.listDishesAction()).map((d) => d.name), ["Keep me"]);
});

test("delete: removes only the dish with that id", async () => {
  signedInAs = "cook-delete";
  await actions.saveDishAction(dish({ name: "Gone" }));
  await actions.saveDishAction(dish({ name: "Stays" }));
  const list = await actions.listDishesAction();
  const gone = list.find((d) => d.name === "Gone")!;
  assert.deepEqual(await actions.deleteDishAction(gone.id), { ok: true });
  assert.deepEqual((await actions.listDishesAction()).map((d) => d.name), ["Stays"]);
});

test("invalid input: a dish with an empty name is refused and nothing is saved", async () => {
  signedInAs = "cook-invalid";
  const outcome = await actions.saveDishAction(dish({ name: "   " }));
  assert.equal(outcome.ok, false);
  assert.equal(typeof (outcome as { error: string }).error, "string");
  assert.deepEqual(await actions.listDishesAction(), []);
});

test("boundary: the cookbook holds MAX_DISHES dishes, and the next save is refused with a clear message", async () => {
  signedInAs = "cook-full";
  for (let i = 0; i < MAX_DISHES; i++) {
    assert.deepEqual(await actions.saveDishAction(dish({ name: `Dish ${i}` })), { ok: true });
  }
  const outcome = await actions.saveDishAction(dish({ name: "One too many" }));
  assert.deepEqual(outcome, {
    ok: false,
    error: `Your cookbook holds ${MAX_DISHES} dishes. Delete one first.`,
  });
  assert.equal((await actions.listDishesAction()).length, MAX_DISHES);
});
