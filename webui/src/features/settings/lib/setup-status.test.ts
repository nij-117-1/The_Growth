/**
 * Tests for the settings setup hints. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/settings/lib/setup-status.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { aiNeedsSetup, aiSetup, aiSetupMessage, questLabel } from "./setup-status";

const profiles = [
  { id: "a", name: "Fast drafts" },
  { id: "b", name: "Deep thinker" },
];

test("no profiles means no-profiles, whatever the defaults say", () => {
  const setup = aiSetup([], { light: null, complex: null });
  assert.equal(setup.state, "no-profiles");
  assert.equal(aiNeedsSetup(setup), true);
  assert.match(aiSetupMessage(setup), /No model yet/);
});

test("profiles without a complex default need one", () => {
  const setup = aiSetup(profiles, { light: "a", complex: null });
  assert.equal(setup.state, "no-complex-default");
  assert.equal(setup.lightName, "Fast drafts");
  assert.equal(aiNeedsSetup(setup), true);
});

test("a default pointing at a missing profile does not count as set", () => {
  const setup = aiSetup(profiles, { light: null, complex: "gone" });
  assert.equal(setup.state, "no-complex-default");
  assert.equal(setup.complexName, null);
});

test("a complex default makes the setup ready and names both defaults", () => {
  const setup = aiSetup(profiles, { light: "a", complex: "b" });
  assert.equal(setup.state, "ready");
  assert.equal(aiNeedsSetup(setup), false);
  assert.equal(
    aiSetupMessage(setup),
    "Default complex model: Deep thinker. Default light model: Fast drafts.",
  );
});

test("ready without a light default says complex is used for everything", () => {
  const setup = aiSetup(profiles, { light: null, complex: "b" });
  assert.match(aiSetupMessage(setup), /No default light model/);
});

test("quest label reflects the system switch", () => {
  assert.equal(questLabel(true), "On");
  assert.equal(questLabel(false), "Off");
});
