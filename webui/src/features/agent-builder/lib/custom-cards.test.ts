import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE_CARD, parseCardDefinition, parseCardDefinitions, readCustomCard, splitCardSource, withCardGuide } from "./custom-cards";

test("the example and the OpenAI wrapper are accepted", () => {
  assert.equal(typeof parseCardDefinition(EXAMPLE_CARD), "object");
  assert.equal(typeof parseCardDefinition(`{"type":"function","function":${EXAMPLE_CARD}}`), "object");
});

test("bad definitions say what to fix", () => {
  const card = (parameters: unknown) => JSON.stringify({ name: "a", description: "d", parameters });
  assert.match(parseCardDefinition("{") as string, /valid JSON/);
  assert.match(parseCardDefinition(card({ type: "string" })) as string, /object/);
  assert.match(parseCardDefinition(card({ type: "object", properties: { x: { type: "array" } } })) as string, /items/);
  assert.match(parseCardDefinition(card({ type: "object", properties: { x: { type: "text" } } })) as string, /type/);
  assert.match(parseCardDefinitions([EXAMPLE_CARD, EXAMPLE_CARD]) as string, /more than once/);
});

test("only an accepted call is a card", () => {
  const part = { type: "tool-card__job_fit", toolCallId: "1", state: "output-available", input: { title: "Sam", score: 7 }, output: { shown: true } };
  assert.deepEqual(readCustomCard(part), { id: "1", kind: "Job fit", title: "Sam", data: { score: 7 } });
  assert.equal(readCustomCard({ ...part, output: { error: true } }), null);
  assert.equal(readCustomCard({ ...part, type: "tool-show_table" }), null);
});

test("lists, bare schemas and top-level lists become cards", () => {
  const schema = { title: "Job Fit", type: "object", properties: { score: { type: "number" } } };
  const texts = splitCardSource(JSON.stringify([schema, { type: "array", items: { type: "string" } }]), "my file") as string[];
  const cards = parseCardDefinitions(texts);
  assert.ok(Array.isArray(cards));
  assert.deepEqual(cards.map((c) => c.name), ["job_fit", "my_file_2"]);
  assert.deepEqual(Object.keys(cards[1].parameters.properties as object), ["items"]);
});

test("the card guide is replaced, not repeated, and other text stays", () => {
  const cards = parseCardDefinitions([EXAMPLE_CARD]);
  assert.ok(Array.isArray(cards));
  const once = withCardGuide("You are a recruiter.", cards);
  assert.equal(withCardGuide(once, cards), once);
  assert.match(once, /strengths \(list of string\)/);
  assert.equal(withCardGuide(`${once}\n\n## Tone\nKind.`, []), "You are a recruiter.\n\n## Tone\nKind.");
});
