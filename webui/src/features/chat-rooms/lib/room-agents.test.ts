import assert from "node:assert/strict";
import { test } from "node:test";
import { updatePersonalState, type PersonalState } from "@/features/agent-builder/lib/personal-store";
import type { PersonalAgent } from "@/features/agent-builder/lib/personal-model";
import { roomAgentOptions, roomModelNames, roomSpeaker } from "./room-agents";
import { STARTER_PERSONAS } from "./starter-personas";

function personalAgent(id: string, name: string, flags: Partial<PersonalAgent>): PersonalAgent {
  return {
    id,
    name,
    description: `${name} description`,
    avatar: "🧪",
    systemPrompt: "Be helpful.",
    model: "",
    temperature: 0.7,
    topP: 1,
    maxTokens: 0,
    starters: [],
    autoSpeak: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...flags,
  };
}

async function givePersonalAgents(username: string, agents: PersonalAgent[]) {
  await updatePersonalState(username, (current: PersonalState) => ({ ...current, agents }));
}

test("a user with no saved or personal agents still gets every starter, sorted by name", async () => {
  const options = await roomAgentOptions("agents-empty-user");
  assert.equal(options.length, STARTER_PERSONAS.length);
  assert.ok(options.every((o) => o.kind === "starter"));
  const names = options.map((o) => o.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
});

test("room agent options never carry secrets or model keys", async () => {
  const options = await roomAgentOptions("agents-keys-user");
  for (const option of options) {
    assert.deepEqual(Object.keys(option).sort(), ["about", "avatar", "id", "kind", "name"]);
  }
});

test("only a personal agent marked for rooms is offered, and only to its owner", async () => {
  await givePersonalAgents("agents-owner", [
    personalAgent("my-room-agent", "Room Agent", { chatRoomEligible: true }),
    personalAgent("my-persona", "Coach Persona", { persona: true }),
    personalAgent("my-private", "Private Notes", {}),
  ]);

  const ownerIds = (await roomAgentOptions("agents-owner")).map((o) => o.id);
  assert.ok(ownerIds.includes("my-room-agent"));
  assert.ok(ownerIds.includes("my-persona"));
  assert.equal(ownerIds.includes("my-private"), false);

  const otherIds = (await roomAgentOptions("agents-stranger")).map((o) => o.id);
  assert.equal(otherIds.includes("my-room-agent"), false);
  assert.equal(otherIds.includes("my-persona"), false);
});

test("a persona is labelled as a persona, and a room agent as an agent", async () => {
  await givePersonalAgents("agents-kinds", [
    personalAgent("my-room-agent", "Room Agent", { chatRoomEligible: true }),
    personalAgent("my-persona", "Coach Persona", { persona: true }),
  ]);
  const kinds = Object.fromEntries((await roomAgentOptions("agents-kinds")).map((o) => [o.id, o.kind]));
  assert.equal(kinds["my-room-agent"], "agent");
  assert.equal(kinds["my-persona"], "persona");
});

test("another user's personal agent cannot be used as a speaker", async () => {
  await givePersonalAgents("agents-speaker-owner", [personalAgent("my-speaker", "Speaker", { chatRoomEligible: true })]);
  assert.equal(await roomSpeaker("agents-speaker-stranger", "my-speaker"), null);
});

test("a personal agent not marked for rooms cannot be used as a speaker, even by its owner", async () => {
  await givePersonalAgents("agents-not-eligible", [personalAgent("my-plain", "Plain", {})]);
  assert.equal(await roomSpeaker("agents-not-eligible", "my-plain"), null);
});

test("an unknown agent id gives no speaker and an empty model name", async () => {
  assert.equal(await roomSpeaker("agents-unknown", "my-does-not-exist"), null);
  assert.equal(await roomSpeaker("agents-unknown", "not-a-real-agent"), null);
  assert.deepEqual(await roomModelNames("agents-unknown", ["my-does-not-exist", "not-a-real-agent"]), {
    "my-does-not-exist": "",
    "not-a-real-agent": "",
  });
});
