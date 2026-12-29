import { test } from "node:test";
import assert from "node:assert/strict";
import { DiagramFormSchema, DiagramActionInputSchema, DiagramResponseSchema } from "./index";

test("form: a minimal valid request fills in defaults", () => {
  const parsed = DiagramFormSchema.parse({ instruction: "Draw a login flow" });
  assert.deepEqual(parsed, {
    format: "mermaid",
    instruction: "Draw a login flow",
    context: "",
    existing_mermaid: "",
    existing_drawio: "",
  });
});

test("form: instruction is trimmed", () => {
  assert.equal(DiagramFormSchema.parse({ instruction: "  Steps  " }).instruction, "Steps");
});

const invalidInstructions: Array<[string, unknown, string]> = [
  ["empty", "", "Instruction is required"],
  ["whitespace only", "   ", "Instruction is required"],
  ["too long", "x".repeat(2001), "Keep the instruction under 2,000 characters"],
];

for (const [name, value, message] of invalidInstructions) {
  test(`form: instruction ${name} is rejected with a plain message`, () => {
    const result = DiagramFormSchema.safeParse({ instruction: value });
    assert.equal(result.success, false);
    assert.ok(result.error?.issues.some((issue) => issue.message === message), `expected "${message}"`);
  });
}

test("form: a missing instruction is rejected", () => {
  assert.equal(DiagramFormSchema.safeParse({}).success, false);
});

test("form: an instruction of exactly 2000 characters is accepted", () => {
  assert.equal(DiagramFormSchema.safeParse({ instruction: "x".repeat(2000) }).success, true);
});

test("form: an unknown format is rejected", () => {
  assert.equal(DiagramFormSchema.safeParse({ instruction: "a", format: "png" }).success, false);
});

test("form: mermaid code over 60,000 characters is rejected", () => {
  const result = DiagramFormSchema.safeParse({ instruction: "a", existing_mermaid: "x".repeat(60001) });
  assert.equal(result.success, false);
  assert.equal(result.error?.issues[0]?.message, "The code is too long to send. Start a new diagram.");
});

test("form: draw.io XML up to 100,000 characters is accepted, above is rejected", () => {
  assert.equal(DiagramFormSchema.safeParse({ instruction: "a", existing_drawio: "x".repeat(100000) }).success, true);
  assert.equal(DiagramFormSchema.safeParse({ instruction: "a", existing_drawio: "x".repeat(100001) }).success, false);
});

test("action input: render_error is optional but capped at 2000 characters", () => {
  assert.equal(DiagramActionInputSchema.safeParse({ instruction: "a" }).success, true);
  assert.equal(DiagramActionInputSchema.safeParse({ instruction: "a", render_error: "e".repeat(2000) }).success, true);
  assert.equal(DiagramActionInputSchema.safeParse({ instruction: "a", render_error: "e".repeat(2001) }).success, false);
});

test("response: status defaults to success when the server omits it", () => {
  const parsed = DiagramResponseSchema.parse({ message: "Added a node", code: "graph TD", format: "mermaid" });
  assert.equal(parsed.status, "success");
});

test("response: a missing code field is rejected", () => {
  assert.equal(DiagramResponseSchema.safeParse({ message: "m", format: "mermaid" }).success, false);
});
