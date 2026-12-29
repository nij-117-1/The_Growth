// src/features/sessions/lib/session-name.test.ts
/**
 * Plain-Node checks for session naming. Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/sessions/lib/session-name.test.ts')"
 */
import assert from "node:assert/strict";
import { deriveSessionName, isDefaultSessionName, toSessionName } from "./session-name";

const data = (key: string, value: unknown) => ({ [key]: JSON.stringify(value) });

assert.ok(isDefaultSessionName("Session 12"));
assert.ok(isDefaultSessionName("New session"));
assert.ok(!isDefaultSessionName("Session 1 (chess)"));

assert.equal(toSessionName("  What is\n a monad? "), "What is a monad?");
assert.equal(toSessionName("__random__"), null);
assert.ok((toSessionName("😀".repeat(80)) as string).length <= 60);

// The oldest exchange is the first query.
assert.equal(
  deriveSessionName(data("learning.explainer.explain.history.v1", [{ label: "second" }, { label: "first" }])),
  "first"
);
assert.equal(
  deriveSessionName(
    data("linguistic.roleplay.history.v1", [
      { role: "assistant", content: "Hi" },
      { role: "user", content: "A table for two" },
    ])
  ),
  "A table for two"
);

// A draft that was never submitted does not name the session.
assert.equal(deriveSessionName(data("tools.diagram.generate.v2", { form: { instruction: "Log" }, result: null })), null);
assert.equal(
  deriveSessionName(data("tools.diagram.generate.v2", { form: { instruction: "Login flow" }, result: {} })),
  "Login flow"
);
assert.equal(deriveSessionName({ "practice.debate.session.v2": "not json" }), null);

// Case File: the case title names the session.
assert.equal(deriveSessionName(data("practice.deduction.game.v1", { data: { title: "The blue pot" } })), "The blue pot");

console.log("session-name: ok");
