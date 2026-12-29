/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/science.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMON_TOOLS, commonId, studioExercises } from "./exercises";
import { BROWSER_TOOLS, RELATED_TOOLS, findStudio } from "./studios";

const SCIENCE = "science";
const SCIENCE_NAME = "Science and technology";

/** The tools the /create/studio/science page lists: own exercises that are not common tools. */
const commonIds = new Set<string>(COMMON_TOOLS.map((tool) => commonId(SCIENCE, tool.key)));
const ownScience = () =>
  studioExercises.filter((e) => e.id.startsWith(`studio-${SCIENCE}-`) && !commonIds.has(e.id));
const commonScience = () => COMMON_TOOLS.map((tool) => studioExercises.find((e) => e.id === commonId(SCIENCE, tool.key)));

test("the science route resolves to its studio and not to a neighbouring slug", () => {
  const studio = findStudio(SCIENCE);
  assert.equal(studio?.name, SCIENCE_NAME);
  assert.equal(studio?.photo, true);
  assert.ok(studio?.blurb.length);
  for (const bad of ["Science", "sciences", "science-fiction", "sci"]) {
    assert.equal(findStudio(bad), undefined, `"${bad}" should not match`);
  }
});

test("the science page shows exactly the three own tools, in catalogue order, linked to their exercise", () => {
  const own = ownScience();
  assert.deepEqual(
    own.map((e) => e.id),
    ["studio-science-hypothesis", "studio-science-experiment", "studio-science-invention"],
  );
  assert.deepEqual(
    own.map((e) => e.title),
    ["Hypothesis maker", "Experiment designer", "Invention lab"],
  );
  for (const e of own) assert.equal(e.group, SCIENCE_NAME);
});

test("science has no browser tools and no related tools elsewhere in the app", () => {
  assert.equal(BROWSER_TOOLS.filter((tool) => tool.studio === SCIENCE).length, 0);
  assert.equal(RELATED_TOOLS[SCIENCE], undefined);
});

test("the five common tools for science all exist, with its own starters", () => {
  const common = commonScience();
  assert.equal(common.length, COMMON_TOOLS.length);
  for (const e of common) assert.ok(e, "a common science tool is missing");
  const drill = common.find((e) => e?.id === commonId(SCIENCE, "drill"));
  assert.ok(drill);
  assert.equal(drill.starters.length, 5);
  assert.ok(drill.starters.some((s) => s.startsWith("Ask three why questions")));
});

test("each science exercise has five unique, non-empty starters and a Back link to the science page", () => {
  const science = studioExercises.filter((e) => e.group === SCIENCE_NAME);
  assert.equal(science.length, 3 + COMMON_TOOLS.length);
  for (const e of science) {
    assert.equal(e.back?.href, `/create/studio/${SCIENCE}`, `${e.id} back link`);
    assert.equal(e.back?.label, SCIENCE_NAME);
    assert.equal(e.starters.length, 5, `${e.id} starter count`);
    assert.equal(new Set(e.starters).size, e.starters.length, `${e.id} duplicate starters`);
    for (const s of e.starters) assert.ok(s.trim().length > 0, `${e.id} has an empty starter`);
  }
});

test("science tools accept text or a photo (never photo-only), and never ask for a field", () => {
  for (const e of studioExercises.filter((x) => x.group === SCIENCE_NAME)) {
    assert.ok(["text", "either"].includes(e.input), `${e.id} input ${e.input}`);
    assert.notEqual(e.usesField, true, `${e.id} must not use the field`);
    assert.match(e.challenge, /Ignore the Field value unless it clearly belongs to Science and technology/, e.id);
  }
});

test("science AI instructions carry the safety rule, and the experiment asks for a fair test", () => {
  const safety = "If tools, heat, blades, chemicals, electricity or physical strain are involved, include the key safety point.";
  for (const e of studioExercises.filter((x) => x.group === SCIENCE_NAME)) {
    assert.ok(e.challenge.includes(safety), `${e.id} challenge lacks safety rule`);
    assert.ok(e.coach.includes(safety), `${e.id} coach lacks safety rule`);
  }
  const experiment = studioExercises.find((e) => e.id === "studio-science-experiment");
  assert.ok(experiment);
  assert.match(experiment.coach, /control/);
  assert.match(experiment.coach, /single changed variable/);
});

test("science coach text states that the AI cannot hear or watch the work", () => {
  for (const e of studioExercises.filter((x) => x.group === SCIENCE_NAME)) {
    assert.match(e.coach, /You cannot hear or watch the work/, e.id);
  }
});
