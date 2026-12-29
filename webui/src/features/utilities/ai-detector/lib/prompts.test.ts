import { test } from "node:test";
import assert from "node:assert/strict";
import { detectOrder, detectSchema, humanizeOrder, humanizeSchema } from "./prompts";

/** Keys of a schema in the order the model is asked to fill them. */
const keysOf = (schema: { shape: Record<string, unknown> }) => Object.keys(schema.shape);

const orderCases = [
  { name: "detect", schema: detectSchema, order: detectOrder },
  { name: "humanize", schema: humanizeSchema, order: humanizeOrder },
];

for (const { name, schema, order } of orderCases) {
  test(`${name}: order rule covers every schema field exactly once`, () => {
    const declared = [...order.reasoning, ...order.numeric].sort();
    assert.deepEqual(declared, [...keysOf(schema)].sort());
  });

  test(`${name}: reasoning fields come before every numeric field in the schema`, () => {
    const keys = keysOf(schema);
    const lastReasoning = Math.max(...order.reasoning.map((key) => keys.indexOf(key)));
    const firstNumeric = Math.min(...order.numeric.map((key) => keys.indexOf(key)));
    assert.ok(lastReasoning < firstNumeric, `reasoning must precede numeric in ${keys.join(", ")}`);
  });
}

test("detect: the score and verdict are the last fields the model fills", () => {
  assert.deepEqual(detectOrder.numeric, ["ai_score", "verdict"]);
});
