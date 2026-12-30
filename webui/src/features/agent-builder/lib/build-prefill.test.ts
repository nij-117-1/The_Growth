// src/features/agent-builder/lib/build-prefill.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { IDEA_MAX, buildHref, ideaFromQuery } from "./build-prefill";

test("ideaFromQuery trims and collapses whitespace", () => {
  assert.equal(ideaFromQuery("  A  maths\n tutor  "), "A maths tutor");
});

test("ideaFromQuery takes the first value of a repeated parameter", () => {
  assert.equal(ideaFromQuery(["first", "second"]), "first");
});

test("ideaFromQuery returns empty for a missing or empty value", () => {
  assert.equal(ideaFromQuery(undefined), "");
  assert.equal(ideaFromQuery(""), "");
  assert.equal(ideaFromQuery([]), "");
});

test("ideaFromQuery caps the length", () => {
  assert.equal(ideaFromQuery("x".repeat(IDEA_MAX + 50)).length, IDEA_MAX);
});

test("buildHref encodes the idea into the builder route", () => {
  assert.equal(buildHref("A tutor & coach"), "/agent-builder/setup/build?idea=A%20tutor%20%26%20coach");
});

test("buildHref without an idea goes to the plain builder", () => {
  assert.equal(buildHref("   "), "/agent-builder/setup/build");
});
