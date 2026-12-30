// src/features/agent-builder/components/chat/chat-model.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_MODEL_LABEL, isNoModel } from "./chat-model";

test("an agent without a model is recognised", () => {
  assert.equal(isNoModel(NO_MODEL_LABEL), true);
});

test("an agent with a real model, a remote agent, or no value is not treated as missing a model", () => {
  assert.equal(isNoModel("gpt-a"), false);
  assert.equal(isNoModel("A2A"), false);
  assert.equal(isNoModel(undefined), false);
  assert.equal(isNoModel(""), false);
});
