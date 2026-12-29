/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/business.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMON_TOOLS, commonId, studioExercises } from "./exercises";
import { BROWSER_TOOLS, RELATED_TOOLS, findStudio } from "./studios";

const OWN_IDS = ["studio-business-problems", "studio-business-idea-test", "studio-business-pitch"];

const ownTools = () => studioExercises.filter((e) => e.id.startsWith("studio-business-") && !COMMON_TOOLS.some((t) => commonId("business", t.key) === e.id));

test("the business studio resolves with its name and full ready-made lists", () => {
  const studio = findStudio("business");
  assert.ok(studio, "business must be a studio slug");
  assert.equal(studio.name, "Business and innovation");
  assert.equal(studio.photo, false, "business work is text, so no photo upload");
  for (const key of ["techniques", "drills", "masters", "projects"] as const) {
    assert.ok(studio[key].length >= 5, `${key} needs at least 5 items`);
    assert.ok(studio[key].every((item) => item.trim().length > 0), `${key} has an empty item`);
  }
});

test("business has no browser tools and no related tools, so its page lists only exercises", () => {
  assert.equal(BROWSER_TOOLS.filter((tool) => tool.studio === "business").length, 0);
  assert.equal(RELATED_TOOLS["business"], undefined);
});

test("the business page lists exactly its three own tools, in the business group", () => {
  const own = ownTools();
  assert.deepEqual(own.map((e) => e.id).sort(), [...OWN_IDS].sort());
  for (const e of own) {
    assert.equal(e.app, "studio");
    assert.equal(e.group, "Business and innovation");
    assert.equal(e.input, "text", `${e.id} should take text only`);
    assert.deepEqual(e.back, { href: "/create/studio/business", label: "Business and innovation" });
  }
});

test("each own business tool has a title, a blurb, a time and at least five starters", () => {
  for (const e of ownTools()) {
    assert.ok(e.title.trim().length > 0, e.id);
    assert.ok(e.blurb.trim().length > 0, e.id);
    assert.ok(e.minutes > 0, `${e.id} needs a positive time`);
    assert.ok(e.starters.length >= 5, `${e.id} needs at least 5 starters`);
    assert.ok(e.starters.every((s) => s.trim().length > 0), `${e.id} has an empty starter`);
  }
});

test("the five common tools exist for business, do not ask for a field, and go back to business", () => {
  for (const tool of COMMON_TOOLS) {
    const found = studioExercises.find((e) => e.id === commonId("business", tool.key));
    assert.ok(found, `missing ${tool.key} for business`);
    assert.equal(found.usesField, false);
    assert.equal(found.input, "text");
    assert.equal(found.back?.href, "/create/studio/business");
  }
});

test("business own tool ids do not collide with its common tool ids", () => {
  const common = new Set(COMMON_TOOLS.map((t) => commonId("business", t.key)));
  for (const id of OWN_IDS) assert.equal(common.has(id), false, id);
});

test("business challenges ask for a real problem, a riskiest assumption and a cheap test", () => {
  const problems = studioExercises.find((e) => e.id === "studio-business-problems");
  const test_ = studioExercises.find((e) => e.id === "studio-business-idea-test");
  assert.ok(problems && test_);
  assert.match(problems.challenge, /real problem/i);
  assert.match(test_.challenge, /riskiest assumption/i);
  assert.match(test_.challenge, /cheap test/i);
  assert.match(test_.coach, /sceptic/i);
});
