/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/common-tools.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMON_TOOLS, commonId, studioExercises, type CommonKey } from "./exercises";
import { ALL_STUDIOS, ANY_STUDIO, findStudio, STUDIOS, type Studio } from "./studios";

const byId = (id: string) => studioExercises.find((exercise) => exercise.id === id);

test("each common tool's daily tasks come from the matching studio list", () => {
  const source: Record<CommonKey, (studio: Studio) => string[]> = {
    learn: (studio) => studio.techniques.map((t) => `Today's technique: ${t}. Find or recall how it works, try it for 10 minutes, then note what changed.`),
    drill: (studio) => studio.drills,
    master: (studio) => studio.masters.map((m) => `Study ${m}. Pick one piece of work. Write two things you notice and one you will try.`),
    project: (studio) => studio.projects.map((p) => `Make this: ${p}`),
    feedback: () => [
      "Share a piece you finished recently. What did you want it to do?",
      "Share something unfinished. Where are you stuck?",
      "Share your latest practice. Which part felt weakest?",
      "Share a piece you are proud of. What would you still change?",
      "Share a second try at something. What did you change?",
    ],
  };
  for (const studio of ALL_STUDIOS) {
    for (const tool of COMMON_TOOLS) {
      const exercise = byId(commonId(studio.slug, tool.key));
      assert.ok(exercise, `${studio.slug} ${tool.key}`);
      assert.deepEqual(exercise.starters, source[tool.key](studio), `${studio.slug} ${tool.key}`);
    }
  }
});

test("only the any-field studio asks for a field, and only it says to fit the field", () => {
  for (const exercise of studioExercises) {
    const studio = ALL_STUDIOS.find((item) => item.name === exercise.group);
    assert.ok(studio, `no studio for ${exercise.id}`);
    const anyField = studio.slug === ANY_STUDIO;
    // Own tools leave usesField unset; only the common tools of the any-field studio set it.
    assert.equal(Boolean(exercise.usesField), anyField, exercise.id);
    if (anyField) {
      assert.match(exercise.challenge, /Fit everything to the person's Field/, exercise.id);
    } else {
      assert.match(exercise.challenge, /Ignore the Field value/, exercise.id);
      assert.doesNotMatch(exercise.challenge, /Fit everything/, exercise.id);
    }
  }
});

test("music tools say that no audio is sent, and other studios do not", () => {
  for (const tool of COMMON_TOOLS) {
    const music = byId(commonId("music", tool.key));
    assert.ok(music, commonId("music", tool.key));
    assert.ok(music.blurb.endsWith("No audio is sent: the AI only reads your words."), music.id);
    assert.match(music.coach, /You only get text/, music.id);
    const art = byId(commonId("art", tool.key));
    assert.ok(art, commonId("art", tool.key));
    assert.ok(!art.blurb.includes("No audio"), art.id);
  }
});

test("studios without a photo take text only; studios with one accept either", () => {
  for (const studio of STUDIOS) {
    for (const tool of COMMON_TOOLS) {
      const exercise = byId(commonId(studio.slug, tool.key));
      assert.equal(exercise?.input, studio.photo ? "either" : "text", exercise?.id);
    }
  }
});

test("every studio exercise has a Back link to its own studio page", () => {
  for (const exercise of studioExercises) {
    const studio = ALL_STUDIOS.find((item) => item.name === exercise.group);
    assert.ok(studio, exercise.id);
    assert.deepEqual(exercise.back, { href: `/create/studio/${studio.slug}`, label: studio.name }, exercise.id);
    assert.ok(findStudio(studio.slug), exercise.id);
  }
});

test("every fixed studio has at least one studio-specific tool beyond the five common ones", () => {
  const commonIds = new Set(ALL_STUDIOS.flatMap((studio) => COMMON_TOOLS.map((tool) => commonId(studio.slug, tool.key))));
  for (const studio of STUDIOS) {
    const own = studioExercises.filter((exercise) => exercise.id.startsWith(`studio-${studio.slug}-`) && !commonIds.has(exercise.id));
    assert.ok(own.length >= 1, `no own tools for ${studio.slug}`);
  }
  const anyOwn = studioExercises.filter((exercise) => exercise.id.startsWith("studio-any-") && !commonIds.has(exercise.id));
  assert.equal(anyOwn.length, 0);
});

test("exercise ids are unique across own and common tools", () => {
  const ids = studioExercises.map((exercise) => exercise.id);
  assert.equal(new Set(ids).size, ids.length);
});
