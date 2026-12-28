// src/features/agent-builder/components/chat/agent-groups.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { type HeaderAgent, groupAgents, matchAgents } from "./agent-groups";

const AGENTS: HeaderAgent[] = [
  { id: "tutor", name: "Tutor", kind: "agent", model: "gpt-a", prebuilt: true, description: "Explains any topic step by step" },
  { id: "old", name: "Old Tutor", kind: "agent", model: "gpt-b", prebuilt: true, disabled: true },
  { id: "mine", name: "My Coach", kind: "agent", model: "gpt-a", personal: true, persona: true, description: "Talk only" },
  { id: "team", name: "Team Helper", kind: "a2a" },
];

test("groups agents in display order and drops empty groups", () => {
  const groups = groupAgents(AGENTS, "");
  assert.deepEqual(
    groups.map((group) => [group.label, group.agents.map((agent) => agent.id)]),
    [
      ["Prebuilt", ["tutor"]],
      ["Your own", ["mine"]],
      ["Shared", ["team"]],
      ["Turned off", ["old"]],
    ],
  );
});

test("an agent appears in exactly one group", () => {
  const ids = groupAgents(AGENTS, "").flatMap((group) => group.agents.map((agent) => agent.id));
  assert.equal(ids.length, new Set(ids).size);
});

test("search matches name, description, and model, ignoring case", () => {
  assert.deepEqual(matchAgents(AGENTS, "STEP").map((agent) => agent.id), ["tutor"]);
  assert.deepEqual(matchAgents(AGENTS, "gpt-a").map((agent) => agent.id), ["tutor", "mine"]);
  assert.deepEqual(matchAgents(AGENTS, "  coach  ").map((agent) => agent.id), ["mine"]);
});

test("an empty query keeps every agent, and a query with no match gives no groups", () => {
  assert.equal(matchAgents(AGENTS, "   ").length, AGENTS.length);
  assert.deepEqual(groupAgents(AGENTS, "nothing-like-this"), []);
});
