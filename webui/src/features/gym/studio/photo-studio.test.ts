/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/photo-studio.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMON_TOOLS, commonId, studioExercises } from "./exercises";
import { BROWSER_TOOLS, RELATED_TOOLS, findStudio } from "./studios";

const PHOTO = "photo";

/** The same filter the /create/studio/[studio] page applies to build "tools" for a studio. */
const ownToolsFor = (slug: string) => {
  const commonIds = new Set<string>(COMMON_TOOLS.map((tool) => commonId(slug, tool.key)));
  return studioExercises.filter((e) => e.id.startsWith(`studio-${slug}-`) && !commonIds.has(e.id));
};

test("the photo studio resolves by exact slug and takes photos for feedback", () => {
  const studio = findStudio(PHOTO);
  assert.ok(studio, "photo studio exists");
  assert.equal(studio.name, "Photo and film");
  assert.equal(studio.photo, true);
  assert.equal(findStudio("photo/"), undefined);
  assert.equal(findStudio("Photo"), undefined);
});

test("the photo studio has enough ready-made tasks for each common tool", () => {
  const studio = findStudio(PHOTO);
  assert.ok(studio);
  for (const list of [studio.techniques, studio.drills, studio.masters, studio.projects]) {
    assert.ok(list.length >= 5, "at least 5 entries");
    assert.ok(list.every((item) => item.trim().length > 0), "no blank entries");
  }
});

test("the photo studio has no in-browser tool, and its related tool exists in the app", () => {
  assert.equal(BROWSER_TOOLS.filter((tool) => tool.studio === PHOTO).length, 0);
  assert.deepEqual(
    RELATED_TOOLS[PHOTO]?.map((tool) => tool.href),
    ["/think/observation-trainer"],
  );
});

test("the photo studio's own tools are the four catalogued exercises, in order", () => {
  const own = ownToolsFor(PHOTO);
  assert.deepEqual(
    own.map((e) => e.id),
    ["studio-photo-composition", "studio-photo-shots", "studio-photo-story", "studio-photo-editing"],
  );
});

test("each photo own tool has its catalogue title, input mode and minutes", () => {
  const expected: [id: string, title: string, input: "text" | "either", minutes: number][] = [
    ["studio-photo-composition", "Composition trainer", "either", 10],
    ["studio-photo-shots", "Shot planner", "text", 15],
    ["studio-photo-story", "Visual story", "either", 30],
    ["studio-photo-editing", "Editing practice", "either", 15],
  ];
  for (const [id, title, input, minutes] of expected) {
    const exercise = studioExercises.find((e) => e.id === id);
    assert.ok(exercise, id);
    assert.equal(exercise.title, title, id);
    assert.equal(exercise.input, input, id);
    assert.equal(exercise.minutes, minutes, id);
  }
});

test("photo own tools link back to the photo studio page and are grouped under it", () => {
  for (const exercise of ownToolsFor(PHOTO)) {
    assert.equal(exercise.group, "Photo and film", exercise.id);
    assert.deepEqual(exercise.back, { href: "/create/studio/photo", label: "Photo and film" }, exercise.id);
    assert.equal(exercise.usesField, undefined, exercise.id);
  }
});

test("photo own tools have task starters and a non-empty placeholder", () => {
  for (const exercise of ownToolsFor(PHOTO)) {
    assert.ok(exercise.starters.length >= 5, exercise.id);
    assert.ok(exercise.placeholder && exercise.placeholder.trim().length > 0, exercise.id);
    assert.ok(exercise.challenge.includes("Ignore the Field value"), exercise.id);
  }
});

test("the photo page's common tools are all present, accept photos, and say nothing about audio", () => {
  const common = COMMON_TOOLS.map((tool) => studioExercises.find((e) => e.id === commonId(PHOTO, tool.key)));
  assert.equal(common.length, 5);
  for (const exercise of common) {
    assert.ok(exercise, "common tool exists");
    assert.equal(exercise.input, "either", exercise.id);
    assert.equal(exercise.group, "Photo and film", exercise.id);
    assert.ok(!exercise.blurb.includes("No audio"), exercise.id);
  }
});

test("the photo page's tool list does not mix in another studio's tools", () => {
  const own = ownToolsFor(PHOTO);
  for (const exercise of own) {
    assert.ok(!exercise.id.startsWith("studio-art-"), exercise.id);
    assert.ok(!exercise.id.startsWith("studio-music-"), exercise.id);
  }
  // A prefix match must not catch a longer slug, so "studio-photo-" never matches a different studio.
  assert.ok(studioExercises.every((e) => !e.id.startsWith("studio-photography-")));
});
