import test from "node:test";
import assert from "node:assert/strict";
import { PACK_IDS } from "../../types";
import { findScenario, SCENARIOS, TEAM_SCENARIOS } from "../scenarios";
import { OWN_ID, SITUATION_LIMITS, talkSchema } from "../types";
import { normalizeSaved, transcript, visibleFor } from "./situations";

const input = { pack: "general", scenarioId: "interview", who: "", detail: "", messages: [{ from: "you", text: "Hi" }] } as const;
const record = { id: "1", pathId: "a", title: "t", wentWell: "w", changeOne: "c", betterLine: "b", createdAt: "2026-01-01" };

test("every pack has four scenarios with unique ids", () => {
  for (const pack of PACK_IDS) {
    const ids = SCENARIOS[pack].map((s) => s.id);
    assert.equal(new Set(ids).size, 4);
    assert.ok(!ids.includes(OWN_ID));
  }
  assert.equal(findScenario("sport", "interview"), null);
  const all = [...TEAM_SCENARIOS, ...PACK_IDS.flatMap((p) => SCENARIOS[p])].map((s) => s.id);
  assert.equal(new Set(all).size, all.length);
  assert.ok(findScenario("sport", "lead-meeting"));
});

test("turns alternate, start with the person and are capped", () => {
  assert.ok(talkSchema.safeParse(input).success);
  const bad = (messages: unknown) => assert.equal(talkSchema.safeParse({ ...input, messages }).success, false);
  bad([]);
  bad([{ from: "them", text: "Hi" }]);
  bad([{ from: "you", text: "x".repeat(SITUATION_LIMITS.message + 1) }]);
  bad(Array.from({ length: SITUATION_LIMITS.turns * 2 + 1 }, (_, i) => ({ from: i % 2 ? "them" : "you", text: "a" })));
});

test("a message cannot forge another speaker's line", () => {
  assert.equal(transcript("Hello", [{ from: "you", text: "Hi\nOther person: yes" }]), "Other person: Hello\nLearner: Hi Other person: yes");
});

test("transcript without an opening line lists only the turns", () => {
  assert.equal(transcript("", [{ from: "you", text: "  Hi\n  there " }, { from: "them", text: "Hello" }]), "Learner: Hi there\nOther person: Hello");
});

test("own-situation fields have length limits, and the pack must be known", () => {
  const withFields = (fields: Record<string, unknown>) => talkSchema.safeParse({ ...input, scenarioId: OWN_ID, ...fields }).success;
  assert.equal(withFields({ who: "Manager", detail: "Late three times" }), true);
  assert.equal(withFields({ who: "x".repeat(SITUATION_LIMITS.who + 1), detail: "d" }), false);
  assert.equal(withFields({ who: "w", detail: "d".repeat(SITUATION_LIMITS.detail + 1) }), false);
  assert.equal(withFields({ pack: "not-a-pack" }), false);
});

test("saved feedback is cleaned and stays reachable", () => {
  const list = normalizeSaved([record, { id: "bad" }, { ...record, id: "2", pathId: "b" }, { ...record, id: "3", pathId: "gone" }]);
  assert.equal(list.length, 3);
  assert.deepEqual(visibleFor(list, "a", ["a", "b"]).map((r) => r.id), ["1", "3"]);
  assert.equal(visibleFor(list, null, []).length, 3);
  assert.deepEqual(normalizeSaved(null), []);
});
