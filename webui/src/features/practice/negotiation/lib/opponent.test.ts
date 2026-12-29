// Tests for the counterparty turn: state normalising, transcript format, privacy of the prompt, and reply parsing.
import { test } from "node:test";
import assert from "node:assert/strict";
import type OpenAI from "openai";
import { UserFacingError } from "@/lib/action-result";
import type { ChatMessage, NegotiationScenario } from "../types";
import { formatTranscript, normaliseInternalPosition, opponentReply } from "./opponent";

const DEFAULT_POSITION = {
  satisfaction: 5,
  willingness_to_concede: "medium",
  concessions_made: [],
  key_demands: [],
};

test("normaliseInternalPosition falls back to the defaults for missing or non-object input", () => {
  for (const raw of [undefined, null, "text", 42, [1, 2]]) {
    assert.deepEqual(normaliseInternalPosition(raw), DEFAULT_POSITION);
  }
});

const satisfactionCases: [unknown, number][] = [
  ["7", 7],
  [7, 7],
  [42, 10],
  [-3, 0],
  ["abc", 5],
  [undefined, 5],
];

for (const [raw, expected] of satisfactionCases) {
  test(`satisfaction ${JSON.stringify(raw)} becomes ${expected}`, () => {
    assert.equal(normaliseInternalPosition({ satisfaction: raw }).satisfaction, expected);
  });
}

const willingnessCases: [unknown, string][] = [
  ["HIGH", "high"],
  ["low", "low"],
  ["Medium", "medium"],
  ["maybe", "medium"],
  [null, "medium"],
];

for (const [raw, expected] of willingnessCases) {
  test(`willingness ${JSON.stringify(raw)} becomes ${expected}`, () => {
    assert.equal(normaliseInternalPosition({ willingness_to_concede: raw }).willingness_to_concede, expected);
  });
}

test("a single string for the lists is wrapped in an array, and empty values give an empty list", () => {
  const position = normaliseInternalPosition({ concessions_made: "a lower rent", key_demands: "" });
  assert.deepEqual(position.concessions_made, ["a lower rent"]);
  assert.deepEqual(position.key_demands, []);
});

test("list items are turned into strings", () => {
  const position = normaliseInternalPosition({ key_demands: ["term", 3, true] });
  assert.deepEqual(position.key_demands, ["term", "3", "true"]);
});

test("formatTranscript writes one [role]: message line per message", () => {
  const history: ChatMessage[] = [
    { role: "opponent", message: "Hello." },
    { role: "user", message: "Let us talk rent." },
  ];
  assert.equal(formatTranscript(history), "[opponent]: Hello.\n[user]: Let us talk rent.");
});

test("formatTranscript of an empty conversation is an empty string", () => {
  assert.equal(formatTranscript([]), "");
});

function scenario(): NegotiationScenario {
  return {
    title: "Office move",
    context: "A small firm is moving.",
    your_role: "Operations lead",
    your_goal: "PRIVATE-TRAINEE-GOAL",
    your_constraints: "PRIVATE-TRAINEE-LIMIT",
    opponent_role: "Landlord",
    opponent_goal: "Keep the tenant for five years",
    opponent_constraints: "Cannot drop rent below the floor",
    key_issues: ["rent"],
    starting_stance_opponent: "Let us start.",
    your_walk_away: "PRIVATE-WALK-AWAY",
  };
}

type FakeReply = Record<string, unknown> | { raw: string } | "none" | { name: string; args: string };

interface FakeCall {
  request: Record<string, unknown> & { messages: { role: string; content: string }[] };
}

/** A fake OpenAI client that records the request and returns one canned tool call. */
function fakeClient(reply: FakeReply) {
  const calls: FakeCall[] = [];
  const client = {
    chat: {
      completions: {
        create: async (request: FakeCall["request"]) => {
          calls.push({ request });
          if (reply === "none") return { choices: [{ message: {} }] };
          let name = "reply_as_opponent";
          let args: string;
          if ("raw" in reply) args = reply.raw as string;
          else if ("name" in reply && "args" in reply) {
            name = reply.name as string;
            args = reply.args as string;
          } else args = JSON.stringify(reply);
          return {
            choices: [{ message: { tool_calls: [{ type: "function", function: { name, arguments: args } }] } }],
          };
        },
      },
    },
  };
  return { client: client as unknown as OpenAI, calls };
}

test("opponentReply returns the trimmed reply and the normalised position", async () => {
  const { client } = fakeClient({
    response: "  Fair enough, but not at that price.  ",
    internal_position: { satisfaction: "6", willingness_to_concede: "LOW", concessions_made: [], key_demands: ["term"] },
  });
  const result = await opponentReply({
    client,
    modelName: "test-model",
    scenario: scenario(),
    history: [],
    userMessage: "Could we start at 1,800?",
  });
  assert.equal(result.reply, "Fair enough, but not at that price.");
  assert.deepEqual(result.position, {
    satisfaction: 6,
    willingness_to_concede: "low",
    concessions_made: [],
    key_demands: ["term"],
  });
});

test("opponentReply never sends the trainee's private goal, limits or walk-away to the model", async () => {
  const { client, calls } = fakeClient({ response: "Noted.", internal_position: {} });
  await opponentReply({ client, modelName: "m", scenario: scenario(), history: [], userMessage: "Hi" });
  const sent = JSON.stringify(calls[0].request.messages);
  assert.equal(sent.includes("PRIVATE-TRAINEE-GOAL"), false);
  assert.equal(sent.includes("PRIVATE-TRAINEE-LIMIT"), false);
  assert.equal(sent.includes("PRIVATE-WALK-AWAY"), false);
  assert.equal(sent.includes("Keep the tenant for five years"), true, "the opponent keeps its own goal");
});

test("opponentReply maps the history roles and sends the user's new message last", async () => {
  const { client, calls } = fakeClient({ response: "Okay.", internal_position: {} });
  await opponentReply({
    client,
    modelName: "m",
    scenario: scenario(),
    history: [
      { role: "opponent", message: "Opening." },
      { role: "user", message: "My reply." },
    ],
    userMessage: "Final offer?",
  });
  const messages = calls[0].request.messages;
  assert.deepEqual(
    messages.slice(1).map((item) => [item.role, item.content]),
    [
      ["assistant", "Opening."],
      ["user", "My reply."],
      ["user", "Final offer?"],
    ],
  );
  assert.equal(calls[0].request.temperature, 0.4);
  assert.deepEqual(calls[0].request.tool_choice, { type: "function", function: { name: "reply_as_opponent" } });
});

const failureCases: [string, FakeReply, string][] = [
  ["no tool call at all", "none", "The opponent did not reply. Try again."],
  ["a different tool name", { name: "other_tool", args: "{}" }, "The opponent did not reply. Try again."],
  ["arguments that are not JSON", { raw: "{not json" }, "The opponent's reply was not valid. Try again."],
  ["a blank reply", { response: "   ", internal_position: {} }, "The opponent did not reply. Try again."],
  ["a reply that is not a string", { response: 12, internal_position: {} }, "The opponent did not reply. Try again."],
];

for (const [label, reply, message] of failureCases) {
  test(`opponentReply throws a user-facing error for ${label}`, async () => {
    const { client } = fakeClient(reply);
    await assert.rejects(
      opponentReply({ client, modelName: "m", scenario: scenario(), history: [], userMessage: "Hi" }),
      (error: unknown) => error instanceof UserFacingError && error.message === message,
    );
  });
}
