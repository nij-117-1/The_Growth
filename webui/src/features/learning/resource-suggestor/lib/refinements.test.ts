// src/features/learning/resource-suggestor/lib/refinements.test.ts
/** Run: node -e "require('jiti')(process.cwd())('./src/features/learning/resource-suggestor/lib/refinements.test.ts')" from webui/ */
import { test } from "node:test";
import assert from "node:assert/strict";
import { REFINEMENTS } from "./refinements";
import { RefinementIdSchema } from "../types";

test("every refine control has a label and a one-run constraint line", () => {
  for (const id of RefinementIdSchema.options) {
    const entry = REFINEMENTS[id];
    assert.ok(entry.label.length > 0, `${id} needs a label`);
    assert.match(entry.constraint, /^Constraint for this run: /, `${id} constraint must say it is for this run only`);
  }
});

test("refine table and schema list the same ids, so no control is missing", () => {
  assert.deepEqual(Object.keys(REFINEMENTS).sort(), [...RefinementIdSchema.options].sort());
});

test("an unknown refinement id has no constraint, so the server rejects it instead of guessing", () => {
  assert.equal(RefinementIdSchema.safeParse("not_a_refinement").success, false);
  assert.equal((REFINEMENTS as Record<string, unknown>)["not_a_refinement"], undefined);
});
