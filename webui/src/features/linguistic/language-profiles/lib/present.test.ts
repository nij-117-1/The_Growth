// Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/linguistic/language-profiles/lib/present.test.ts')"
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { learningText, pairText } from "./present";

describe("pairText", () => {
  it("joins the native and target language with an arrow", () => {
    assert.equal(pairText("English", "Japanese"), "English → Japanese");
  });
});

describe("learningText", () => {
  it("says the level is not set when none is chosen", () => {
    assert.equal(learningText({}), "Level not set");
  });

  it("shows the level alone when there is no goal", () => {
    assert.equal(learningText({ level: "B1" }), "Level B1");
  });

  it("adds the goal after the level", () => {
    assert.equal(learningText({ level: "A2", goal: "Ordering food" }), "Level A2 · Ordering food");
  });

  it("shows a goal even without a level", () => {
    assert.equal(learningText({ goal: "Travel" }), "Level not set · Travel");
  });
});
