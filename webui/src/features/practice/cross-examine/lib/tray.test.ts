/**
 * Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/cross-examine/lib/tray.test.ts')"
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { canAccuse, trayHint, traySteps, type TrayPick } from "./tray";

const empty: TrayPick = { liar: null, sentence: null, evidence: null, sure: null };

test("nothing picked: three steps, none done, Accuse blocked", () => {
  assert.deepEqual(traySteps(empty).map((s) => s.done), [false, false, false]);
  assert.equal(canAccuse(empty), false);
  assert.equal(trayHint(empty), "Tap the sentence you think is a lie.");
});

test("a witness without a sentence does not count as the lie", () => {
  const pick = { ...empty, liar: 1, sentence: null };
  assert.equal(traySteps(pick)[0]!.done, false);
  assert.equal(trayHint(pick), "Tap the sentence you think is a lie.");
});

test("sentence 0 counts as picked", () => {
  const pick = { ...empty, liar: 0, sentence: 0 };
  assert.equal(traySteps(pick)[0]!.done, true);
});

test("proof is asked for after the lie", () => {
  const pick = { ...empty, liar: 2, sentence: 1 };
  assert.equal(trayHint(pick), "Tap the evidence that breaks it.");
});

test("evidence index 0 counts as picked, and then sureness is asked for", () => {
  const pick = { ...empty, liar: 2, sentence: 1, evidence: 0 };
  assert.equal(traySteps(pick)[1]!.done, true);
  assert.equal(trayHint(pick), "Say how sure you are.");
  assert.equal(canAccuse(pick), false);
});

test("all three done: Accuse is ready", () => {
  const pick = { liar: 0, sentence: 0, evidence: 0, sure: "Guessing" };
  assert.equal(canAccuse(pick), true);
  assert.equal(trayHint(pick), "Ready. Accuse when you are happy with it.");
});
