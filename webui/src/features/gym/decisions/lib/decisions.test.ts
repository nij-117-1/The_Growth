import assert from "node:assert/strict";
import { test } from "node:test";
import { isReady, normalizeDecisions } from "./decisions";

test("a decision is ready on or after its follow-up day, until checked", () => {
  const [d] = normalizeDecisions([{ id: "a", choice: "c", expect: "e", followUp: "2026-01-10", result: null }, { id: "b" }]);
  assert.equal(isReady(d, "2026-01-09"), false);
  assert.equal(isReady(d, "2026-01-10"), true);
  assert.equal(isReady({ ...d, result: { at: "x", what: "", outcome: "yes" } }, "2026-02-01"), false);
});
