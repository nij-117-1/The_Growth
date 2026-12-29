/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/making.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMON_TOOLS, commonId, studioExercises } from "./exercises";
import { BROWSER_TOOLS, RELATED_TOOLS, findStudio } from "./studios";

const OWN_IDS = [
  "studio-making-cooking",
  "studio-making-home",
  "studio-making-crafts",
  "studio-making-fashion",
  "studio-making-woodwork",
];

const ownTools = () => studioExercises.filter((e) => e.id.startsWith("studio-making-") && !COMMON_TOOLS.some((t) => commonId("making", t.key) === e.id));

test("the making studio resolves with its name and a full set of ready-made lists", () => {
  const studio = findStudio("making");
  assert.ok(studio, "making must be a studio slug");
  assert.equal(studio.name, "Making");
  assert.equal(studio.photo, true, "making work can be shown in a photo");
  for (const key of ["techniques", "drills", "masters", "projects"] as const) {
    assert.ok(studio[key].length >= 5, `${key} needs at least 5 items`);
    assert.ok(studio[key].every((item) => item.trim().length > 0), `${key} has an empty item`);
  }
});

test("making has no browser tools and no related tools, so its page lists only exercises", () => {
  assert.equal(BROWSER_TOOLS.filter((tool) => tool.studio === "making").length, 0);
  assert.equal(RELATED_TOOLS["making"], undefined);
});

test("the making page lists exactly its five own tools, in the studio group", () => {
  const own = ownTools();
  assert.deepEqual(own.map((e) => e.id).sort(), [...OWN_IDS].sort());
  for (const e of own) {
    assert.equal(e.app, "studio");
    assert.equal(e.group, "Making");
    assert.deepEqual(e.back, { href: "/create/studio/making", label: "Making" });
  }
});

test("each own making tool has starters, a title and a blurb", () => {
  for (const e of ownTools()) {
    assert.ok(e.title.trim().length > 0, e.id);
    assert.ok(e.blurb.trim().length > 0, e.id);
    assert.ok(e.starters.length >= 5, `${e.id} needs at least 5 starters`);
    assert.ok(e.starters.every((s) => s.trim().length > 0), `${e.id} has an empty starter`);
  }
});

test("the five common tools exist for making with their own ids", () => {
  for (const tool of COMMON_TOOLS) {
    const found = studioExercises.find((e) => e.id === commonId("making", tool.key));
    assert.ok(found, `missing ${tool.key} for making`);
    assert.equal(found.usesField, false);
    assert.equal(found.back?.href, "/create/studio/making");
  }
});

test("making's own tool ids do not collide with its common tool ids", () => {
  const common = new Set(COMMON_TOOLS.map((t) => commonId("making", t.key)));
  for (const id of OWN_IDS) assert.equal(common.has(id), false, id);
});

test("safety wording: home care never sends people to gas, mains electricity or roof work", () => {
  const home = studioExercises.find((e) => e.id === "studio-making-home");
  assert.ok(home);
  assert.match(home.challenge, /gas/i);
  assert.match(home.challenge, /mains electrical/i);
  assert.match(home.challenge, /roof|ladder/i);
  assert.match(home.coach, /professional/i);
});

test("safety wording: woodwork asks for eye protection and clamping advice", () => {
  const wood = studioExercises.find((e) => e.id === "studio-making-woodwork");
  assert.ok(wood);
  assert.match(wood.challenge, /eye protection/i);
  assert.match(wood.challenge, /clamp/i);
});

test("safety wording: cooking coach never claims the food is cooked through or safe", () => {
  const cooking = studioExercises.find((e) => e.id === "studio-making-cooking");
  assert.ok(cooking);
  assert.match(cooking.coach, /cannot taste/i);
  assert.match(cooking.coach, /safe to eat/i);
  assert.match(cooking.challenge, /allergens/i);
});

test("every making AI prompt carries the shared no-audio and safety rules", () => {
  for (const e of ownTools()) {
    assert.match(e.coach, /cannot hear or watch/i, e.id);
    assert.match(e.challenge, /heat, blades/i, e.id);
  }
});
