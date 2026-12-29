/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/performance.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { exercisesFor } from "../catalog";
import { COMMON_TOOLS, commonId, studioExercises } from "./exercises";
import { BROWSER_TOOLS, RELATED_TOOLS, findStudio } from "./studios";

const SLUG = "performance";
const commonIds = new Set<string>(COMMON_TOOLS.map((tool) => commonId(SLUG, tool.key)));

/** The same derivation the [studio] page uses for "Performance tools". */
const ownTools = () =>
  exercisesFor("studio")
    .filter((e) => e.id.startsWith(`studio-${SLUG}-`) && !commonIds.has(e.id))
    .map((e) => ({ id: e.id, title: e.title, blurb: e.blurb, href: `/gym/x/${e.id}`, minutes: e.minutes }));

test("the performance slug resolves to its studio and takes photos", () => {
  const studio = findStudio(SLUG);
  assert.equal(studio?.name, "Performance");
  assert.equal(studio?.photo, true);
  assert.equal(studio?.blurb, "Acting, improv, dance and stage presence.");
});

test("performance has its four own tools, in catalogue order, with the catalogue titles and minutes", () => {
  const expected = [
    { id: "studio-performance-acting", title: "Acting scenes", minutes: 15, href: "/gym/x/studio-performance-acting" },
    { id: "studio-performance-improv", title: "Improv", minutes: 5, href: "/gym/x/studio-performance-improv" },
    { id: "studio-performance-dance", title: "Dance ideas", minutes: 15, href: "/gym/x/studio-performance-dance" },
    { id: "studio-performance-presence", title: "Stage presence", minutes: 10, href: "/gym/x/studio-performance-presence" },
  ];
  assert.deepEqual(ownTools().map(({ blurb: _blurb, ...rest }) => rest), expected);
});

test("own tools never repeat a common tool and are all text-only", () => {
  const own = ownTools();
  for (const tool of own) assert.ok(!commonIds.has(tool.id), tool.id);
  for (const exercise of studioExercises.filter((e) => own.some((o) => o.id === e.id))) {
    assert.equal(exercise.input, "text", exercise.id);
    assert.equal(exercise.starters.length, 5, `${exercise.id} needs five starter tasks`);
    assert.ok(exercise.starters.every((task) => task.trim().length > 0), exercise.id);
  }
});

test("performance has five common tools, each with a Back link to its studio and photo input", () => {
  for (const tool of COMMON_TOOLS) {
    const exercise = studioExercises.find((e) => e.id === commonId(SLUG, tool.key));
    assert.ok(exercise, tool.key);
    assert.equal(exercise.input, "either", exercise.id);
    assert.equal(exercise.minutes, tool.minutes, exercise.id);
    assert.deepEqual(exercise.back, { href: "/create/studio/performance", label: "Performance" }, exercise.id);
    assert.ok(!exercise.usesField, `${exercise.id} should not ask for the field`);
    assert.doesNotMatch(exercise.coach, /No audio is sent/, exercise.id);
  }
});

test("the performance page shows no browser tools and no related tools", () => {
  assert.equal(BROWSER_TOOLS.filter((tool) => tool.studio === SLUG).length, 0);
  assert.equal(RELATED_TOOLS[SLUG], undefined);
});

test("neighbouring or malformed slugs do not open the performance studio", () => {
  for (const bad of ["performances", "Performance", "perform", "performance/", "studio-performance-acting"]) {
    assert.equal(findStudio(bad), undefined, `"${bad}" should not match`);
  }
});

test("each own performance tool has a challenge that ignores the field and a safety line", () => {
  for (const exercise of studioExercises.filter((e) => e.id.startsWith(`studio-${SLUG}-`) && !commonIds.has(e.id))) {
    assert.match(exercise.challenge, /Ignore the Field value/, exercise.id);
    assert.match(exercise.challenge, /blades, chemicals|physical strain/, exercise.id);
    assert.match(exercise.coach, /You only get text/, exercise.id);
  }
});
