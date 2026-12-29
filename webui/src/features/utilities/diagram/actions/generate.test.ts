import { test } from "node:test";
import assert from "node:assert/strict";
import { generateDiagramAction } from "./generate";

// Only the validation path is tested here: invalid input must be refused before any model call.

test("invalid input: empty instruction returns a plain error, no throw", async () => {
  const result = await generateDiagramAction({ format: "mermaid", instruction: "", context: "", existing_mermaid: "", existing_drawio: "" });
  assert.deepEqual(result, { ok: false, error: "Instruction is required" });
});

test("invalid input: an unknown format is refused", async () => {
  const result = await generateDiagramAction({ format: "svg" as "mermaid", instruction: "a flow", context: "", existing_mermaid: "", existing_drawio: "" });
  assert.equal(result.ok, false);
});

test("invalid input: oversized mermaid code is refused before sending", async () => {
  const result = await generateDiagramAction({ format: "mermaid", instruction: "a", context: "", existing_mermaid: "x".repeat(60001), existing_drawio: "" });
  assert.deepEqual(result, { ok: false, error: "The code is too long to send. Start a new diagram." });
});
