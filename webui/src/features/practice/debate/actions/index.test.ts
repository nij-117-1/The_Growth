import { test } from "node:test";
import assert from "node:assert/strict";
import {
  coachDebateStatementAction,
  createPersonaAction,
  debateTurnAction,
  improveDebateTopicAction,
  judgeDebateAction,
  suggestDebateTopicsAction,
} from "./index";

// These tests cover input validation only. Each action checks its input before it reaches the model,
// so invalid input must fail here with a readable message and never call the model.

const validPersona = {
  archetype: "Cynical Academic",
  style: "data-driven",
  intensity: 7,
  influences: "Keynes",
  topic: "Zoos are ethical",
  side: "con" as const,
};

test("persona action: a blank archetype is rejected with a message for the user", async () => {
  const result = await createPersonaAction({ ...validPersona, archetype: "  " });
  assert.deepEqual(result, { ok: false, error: "Invalid persona request: Pick an archetype" });
});

test("persona action: missing required fields are rejected, not thrown", async () => {
  const result = await createPersonaAction({ ...validPersona, topic: "" });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /^Invalid persona request: /);
});

test("turn action: an unknown strategy is rejected", async () => {
  const result = await debateTurnAction({
    system_prompt: "Persona",
    topic: "Zoos",
    history: [],
    strategy: "bluff" as never,
    length: "auto",
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /^Invalid debate turn request: /);
});

test("judge action: a request without transcripts is rejected", async () => {
  const result = await judgeDebateAction({ topic: "Zoos" } as never);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /^Invalid debate judge request: /);
});

test("topic actions: out-of-range input is rejected before the model", async () => {
  const suggest = await suggestDebateTopicsAction({ avoid: Array(101).fill("Topic one") });
  assert.equal(suggest.ok, false);
  if (!suggest.ok) assert.match(suggest.error, /^Invalid topic suggestion request: /);

  const improve = await improveDebateTopicAction({ topic: "ab" });
  assert.equal(improve.ok, false);
  if (!improve.ok) assert.match(improve.error, /^Invalid topic improve request: /);
});

test("coach action: a blank statement is rejected before the model", async () => {
  const result = await coachDebateStatementAction({ topic: "Zoos", side: "pro", statement: "   ", context: [] });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /^Invalid coach request: /);
});
