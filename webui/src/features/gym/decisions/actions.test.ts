/**
 * Tests for the decision journal server actions: input checks, the one-decision-per-id rule, the
 * journal limit, recording a review, deleting, and owner scoping (one user never sees or changes
 * another user's decisions).
 *
 * The signed-in user comes from the session cookie, which does not exist outside a request. So the
 * identity module is replaced with a stub before the actions load. No model or network is used.
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/gym/decisions/actions.test.ts
 */
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { DECISION_LIMIT } from "./lib/decisions";
import { readDecisions } from "./lib/store";

let signedInAs = "decision-alice";

let actions: typeof import("./actions");
before(async () => {
  const guard = (await import("@/features/identity/lib/auth-guard")) as unknown as { validateIdentity: unknown };
  guard.validateIdentity = async () => ({ username: signedInAs, email: "", groups: [], mustChangePassword: false });
  // revalidatePath needs a Next.js request store, which does not exist here. Cache refresh is not under test.
  const cache = (await import("next/cache")) as unknown as { revalidatePath: unknown };
  cache.revalidatePath = () => undefined;
  actions = await import("./actions");
});

const TODAY_PLUS = "2026-03-01";

function entry(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    choice: "Take the evening course",
    options: "Weekend course",
    expect: "Attend at least 3 of the first 4 classes",
    risk: "Work runs late on class days",
    sure: 70,
    followUp: TODAY_PLUS,
    ...overrides,
  };
}

test("happy path: a written decision is saved for its owner, newest first", async () => {
  signedInAs = "decision-happy";
  assert.deepEqual(await actions.addDecisionAction(entry("dec-aaaa0001")), { ok: true });
  assert.deepEqual(await actions.addDecisionAction(entry("dec-aaaa0002", { choice: "Second choice" })), { ok: true });
  const list = await readDecisions("decision-happy");
  assert.deepEqual(list.map((d) => d.id), ["dec-aaaa0002", "dec-aaaa0001"]);
  assert.equal(list[0].result, null);
  assert.equal(list[0].choice, "Second choice");
});

test("empty state: a user with no decisions has an empty journal", async () => {
  assert.deepEqual(await readDecisions("decision-empty"), []);
});

test("invalid input is refused and nothing is stored", async () => {
  signedInAs = "decision-invalid";
  const bad: Array<[string, Record<string, unknown>]> = [
    ["empty choice", { choice: "   " }],
    ["empty expectation", { expect: "" }],
    ["follow-up not a date", { followUp: "next week" }],
    ["confidence below range", { sure: 42 }],
    ["confidence not a step", { sure: 71.5 }],
    ["text over the limit", { choice: "x".repeat(1001) }],
    ["bad id", { id: "short" }],
  ];
  for (const [label, overrides] of bad) {
    const result = await actions.addDecisionAction(entry("dec-bbbb0001", overrides));
    assert.equal(result.ok, false, label);
  }
  assert.deepEqual(await readDecisions("decision-invalid"), []);
});

test("saving the same id twice keeps one decision", async () => {
  signedInAs = "decision-dup";
  await actions.addDecisionAction(entry("dec-cccc0001"));
  await actions.addDecisionAction(entry("dec-cccc0001", { choice: "Changed after save" }));
  const list = await readDecisions("decision-dup");
  assert.equal(list.length, 1);
  assert.equal(list[0].choice, "Take the evening course");
});

test("boundary: the journal stops at DECISION_LIMIT and says so", async () => {
  signedInAs = "decision-full";
  for (let i = 0; i < DECISION_LIMIT; i++) {
    assert.equal((await actions.addDecisionAction(entry(`dec-full${String(i).padStart(4, "0")}`))).ok, true);
  }
  const over = await actions.addDecisionAction(entry("dec-fullover"));
  assert.equal(over.ok, false);
  assert.match(over.ok ? "" : over.error, new RegExp(String(DECISION_LIMIT)));
  assert.equal((await readDecisions("decision-full")).length, DECISION_LIMIT);
});

test("a review records what happened and the outcome", async () => {
  signedInAs = "decision-review";
  await actions.addDecisionAction(entry("dec-dddd0001"));
  assert.deepEqual(
    await actions.reviewDecisionAction({ id: "dec-dddd0001", what: "Attended 4 of 4", outcome: "yes" }),
    { ok: true },
  );
  const [d] = await readDecisions("decision-review");
  assert.equal(d.result?.what, "Attended 4 of 4");
  assert.equal(d.result?.outcome, "yes");
});

test("a review with an unknown outcome is refused and changes nothing", async () => {
  signedInAs = "decision-badreview";
  await actions.addDecisionAction(entry("dec-eeee0001"));
  const result = await actions.reviewDecisionAction({ id: "dec-eeee0001", what: "x", outcome: "maybe" as never });
  assert.equal(result.ok, false);
  const [d] = await readDecisions("decision-badreview");
  assert.equal(d.result, null);
});

test("deleting removes only that decision", async () => {
  signedInAs = "decision-delete";
  await actions.addDecisionAction(entry("dec-ffff0001"));
  await actions.addDecisionAction(entry("dec-ffff0002"));
  assert.deepEqual(await actions.deleteDecisionAction("dec-ffff0001"), { ok: true });
  assert.deepEqual((await readDecisions("decision-delete")).map((d) => d.id), ["dec-ffff0002"]);
});

test("owner scoping: one user's decisions are not visible or changeable by another", async () => {
  signedInAs = "decision-owner-a";
  await actions.addDecisionAction(entry("dec-gggg0001", { choice: "Alice's private choice" }));

  signedInAs = "decision-owner-b";
  assert.deepEqual(await readDecisions("decision-owner-b"), []);
  await actions.addDecisionAction(entry("dec-gggg0002", { choice: "Bob's choice" }));
  await actions.deleteDecisionAction("dec-gggg0001");
  await actions.reviewDecisionAction({ id: "dec-gggg0001", what: "Bob tries", outcome: "no" });

  const alice = await readDecisions("decision-owner-a");
  assert.equal(alice.length, 1);
  assert.equal(alice[0].choice, "Alice's private choice");
  assert.equal(alice[0].result, null);
  assert.deepEqual((await readDecisions("decision-owner-b")).map((d) => d.id), ["dec-gggg0002"]);
});
