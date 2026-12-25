import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeAttempts } from "./attempts";

const base = { exerciseId: "create-idea-gym", app: "create" };

test("drops bad records and sorts newest first", () => {
  const list = normalizeAttempts([
    null,
    { id: "x", ...base, app: "nope", createdAt: "2026-01-01" },
    { id: "a", ...base, createdAt: "2026-01-01" },
    { id: "b", ...base, createdAt: "2026-02-01", feedback: {} },
  ]);
  assert.deepEqual(list.map((a) => a.id), ["b", "a"]);
  assert.equal(list[0].feedback, null);
});
