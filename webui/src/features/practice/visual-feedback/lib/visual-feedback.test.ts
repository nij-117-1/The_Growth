// src/features/practice/visual-feedback/lib/visual-feedback.test.ts
/**
 * Tests for the pure Visual Feedback logic. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/visual-feedback/lib/visual-feedback.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { rubricById, rubricForKind } from "./rubrics";
import { checkImageBytes, checkImageMeta, isSafeThumbnail, sniffImageType } from "./image-check";
import { feedbackInstructions, rubricText } from "./prompt";
import { alignCriteria, entryFromModel, normalizeEntries } from "./normalize";
import { overallRating, previousAttempt, ratingsOverTime, recentSkills, skillsWithTrend, summarise } from "./stats";
import { entryToMarkdown } from "./to-markdown";
import { validateInput } from "./validate";
import { feedbackSchema } from "./schema";
import type { VisualFeedbackEntry } from "../types";

function entry(over: Partial<VisualFeedbackEntry> & { ratings?: number[] } = {}): VisualFeedbackEntry {
  const { ratings = [3, 3, 3, 3, 3], ...rest } = over;
  const rubric = rubricForKind("creative");
  return {
    id: "e1",
    createdAt: "2026-01-01T00:00:00.000Z",
    skill: "Figure drawing",
    focus: "",
    level: "beginner",
    kind: "creative",
    rubricId: "creative",
    overall: "A sketch.",
    criteria: rubric.criteria.map((c, i) => ({ key: c.key, label: c.label, observation: "ok", rating: ratings[i] ?? 3 })),
    strengths: ["a"],
    fixes: ["b", "c"],
    drill: "d",
    cannotTell: "e",
    ...rest,
  };
}

test("rubrics follow the master subject kind", () => {
  assert.equal(rubricForKind("creative").id, "creative");
  assert.equal(rubricForKind("physical").id, "physical");
  assert.equal(rubricForKind("knowledge").id, "generic");
  assert.equal(rubricForKind("mixed").id, "generic");
  assert.equal(rubricForKind(undefined).id, "generic");
  assert.equal(rubricById("nope").id, "generic");
  assert.deepEqual(rubricForKind("creative").criteria.map((c) => c.key), ["proportion", "composition", "line_form", "value_colour", "expression"]);
  assert.ok(rubricForKind("physical").limits.some((l) => /movement/.test(l) && /power/.test(l)));
});

test("physical instructions carry the safety rules, others do not", () => {
  const physical = feedbackInstructions(rubricForKind("physical"));
  assert.match(physical, /Never diagnose an injury/);
  assert.match(physical, /certify/);
  assert.match(physical, /has no coach/);
  assert.match(physical, /stop if it hurts/);
  assert.match(physical, /constraints/);
  assert.doesNotMatch(feedbackInstructions(rubricForKind("creative")), /Never diagnose/);
  assert.match(rubricText(rubricForKind("creative")), /proportion \(Proportion\)/);
});

test("image checks refuse wrong types, empty, huge, and spoofed files", () => {
  assert.equal(checkImageMeta("image/jpeg", 1000), null);
  assert.match(checkImageMeta("image/gif", 1000) ?? "", /JPEG, PNG or WEBP/);
  assert.match(checkImageMeta("image/png", 0) ?? "", /empty/);
  assert.match(checkImageMeta("image/png", 6 * 1024 * 1024) ?? "", /too large/);
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0]);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  assert.equal(sniffImageType(jpeg), "image/jpeg");
  assert.equal(sniffImageType(png), "image/png");
  assert.equal(sniffImageType(webp), "image/webp");
  assert.equal(sniffImageType(new Uint8Array([1, 2, 3, 4])), null);
  assert.deepEqual(checkImageBytes("image/jpeg", jpeg), { type: "image/jpeg" });
  assert.ok("error" in checkImageBytes("image/jpeg", new Uint8Array([1, 2, 3, 4])));
  assert.ok("error" in checkImageBytes("text/html", jpeg));
});

test("thumbnails are only kept when small JPEG data URLs", () => {
  assert.equal(isSafeThumbnail("data:image/jpeg;base64,AAAA", 100), true);
  assert.equal(isSafeThumbnail("data:image/svg+xml;base64,AAAA", 100), false);
  assert.equal(isSafeThumbnail("data:image/jpeg;base64,<script>", 100), false);
  assert.equal(isSafeThumbnail("data:image/jpeg;base64," + "A".repeat(200), 100), false);
  assert.equal(isSafeThumbnail(42, 100), false);
});

test("validateInput trims, limits, and needs a skill and level", () => {
  const ok = validateInput({ skill: "  Thai boxing stance ", focus: "", level: "some", thumbnail: "" });
  assert.ok(ok.ok && ok.value.skill === "Thai boxing stance");
  assert.equal(validateInput({ skill: "", focus: "", level: "some" }).ok, false);
  assert.equal(validateInput({ skill: "x", focus: "", level: "expert" }).ok, false);
  assert.equal(validateInput({ skill: "x".repeat(200), focus: "", level: "some" }).ok, false);
  const bad = validateInput({ skill: "x", focus: "", level: "some", thumbnail: "javascript:alert(1)" });
  assert.ok(bad.ok && bad.value.thumbnail === "");
});

test("schema writes observations before ratings", () => {
  const keys = Object.keys(feedbackSchema.shape);
  assert.equal(keys[0], "overall_observations");
  assert.deepEqual(Object.keys(feedbackSchema.shape.criteria.element.shape), ["criterion", "observation", "rating"]);
});

test("alignCriteria uses rubric order, drops unknown keys and clamps ratings", () => {
  const rubric = rubricForKind("physical");
  const aligned = alignCriteria(rubric, [
    { criterion: "alignment", observation: "straight", rating: 9 },
    { criterion: "Stance_Balance", observation: "wide", rating: 0 },
    { criterion: "power", observation: "x", rating: 5 },
  ]);
  assert.deepEqual(aligned.map((c) => [c.key, c.rating]), [["stance_balance", 1], ["alignment", 5]]);
});

test("entryFromModel limits lists and drops an unsafe thumbnail", () => {
  const built = entryFromModel({
    output: {
      overall_observations: "seen",
      criteria: [{ criterion: "proportion", observation: "o", rating: 4 }],
      strengths: ["a", "b", "c", "d"],
      fixes: ["1", "2", "3"],
      drill: "do it",
      cannot_tell: "colour",
      since_last: "",
    },
    rubric: rubricForKind("creative"),
    id: "x",
    createdAt: "2026-01-01T00:00:00.000Z",
    skill: "sketch",
    focus: "",
    level: "some",
    kind: "creative",
    thumbnail: "http://evil/x.jpg",
  });
  assert.equal(built.strengths.length, 3);
  assert.equal(built.fixes.length, 2);
  assert.equal(built.thumbnail, undefined);
});

test("normalizeEntries skips junk and keeps valid records", () => {
  const list = normalizeEntries([entry(), null, { id: "", createdAt: "x" }, "no", { ...entry({ id: "e2" }), level: "bogus" }]);
  assert.deepEqual(list.map((e) => e.id), ["e1", "e2"]);
  assert.equal(list[1].level, "beginner");
});

test("summarise gives count, averages, weakest criterion and handles empty", () => {
  assert.deepEqual(summarise([]), { count: 0, lastAt: null, averageRatingLast3: null, averageRatingPrev3: null, weakestCriterion: null });
  const list = [
    entry({ id: "1", createdAt: "2026-01-01T00:00:00.000Z", ratings: [2, 2, 2, 2, 2] }),
    entry({ id: "2", createdAt: "2026-01-02T00:00:00.000Z", ratings: [3, 3, 3, 3, 3] }),
    entry({ id: "3", createdAt: "2026-01-03T00:00:00.000Z", ratings: [4, 4, 4, 4, 4] }),
    entry({ id: "4", createdAt: "2026-01-04T00:00:00.000Z", ratings: [4, 5, 5, 5, 5] }),
    entry({ id: "5", createdAt: "2026-01-05T00:00:00.000Z", ratings: [5, 5, 5, 5, 5] }),
    entry({ id: "6", createdAt: "2026-01-06T00:00:00.000Z", ratings: [5, 5, 5, 5, 5] }),
  ];
  const s = summarise(list);
  assert.equal(s.count, 6);
  assert.equal(s.lastAt, "2026-01-06T00:00:00.000Z");
  assert.equal(s.averageRatingLast3, 4.9);
  assert.equal(s.averageRatingPrev3, 3);
  assert.equal(s.weakestCriterion, "Proportion");
  assert.equal(summarise(list.slice(0, 2)).averageRatingPrev3, null);
  assert.equal(overallRating({ criteria: [] }), null);
});

test("ratingsOverTime needs 2 critiques of the same skill and returns oldest first", () => {
  const list = [
    entry({ id: "1", createdAt: "2026-01-01T00:00:00.000Z", ratings: [2, 3, 3, 3, 3] }),
    entry({ id: "2", createdAt: "2026-01-02T00:00:00.000Z", ratings: [4, 3, 3, 3, 3], skill: " figure  DRAWING " }),
    entry({ id: "3", createdAt: "2026-01-03T00:00:00.000Z", skill: "Boxing" }),
  ];
  const series = ratingsOverTime(list, "Figure drawing");
  assert.deepEqual(series[0].ratings, [2, 4]);
  assert.deepEqual(ratingsOverTime(list, "Boxing"), []);
  assert.deepEqual(skillsWithTrend(list).map((s) => s.count), [2]);
});

test("entryToMarkdown has card sections and the limits note", () => {
  const md = entryToMarkdown(entry());
  assert.match(md, /^## Fix next\n1\. b\n2\. c/);
  assert.match(md, /### Proportion: 3\/5/);
  assert.match(md, /## What I can see/);
  assert.doesNotMatch(md, /## Since last time/);
  assert.match(entryToMarkdown(entry({ sinceLast: "Head size fixed." })), /^## Since last time/);
  assert.match(md, /## What I can't tell from a photo/);
});

test("previousAttempt and recentSkills match skill and rubric, newest first", () => {
  const list = [
    entry({ id: "1", createdAt: "2026-01-01T00:00:00.000Z" }),
    entry({ id: "2", createdAt: "2026-01-02T00:00:00.000Z", skill: "figure  drawing" }),
    entry({ id: "3", createdAt: "2026-01-03T00:00:00.000Z", skill: "Boxing", rubricId: "physical" }),
  ];
  assert.equal(previousAttempt(list, "Figure Drawing", "creative")?.id, "2");
  assert.equal(previousAttempt(list, "Figure drawing", "creative", list[1].createdAt)?.id, "1");
  assert.equal(previousAttempt(list, "Figure drawing", "physical"), null);
  assert.deepEqual(recentSkills(list).map((s) => s.skill), ["Boxing", "figure  drawing"]);
});

test("rubric choice and since_last stay optional", () => {
  const picked = validateInput({ skill: "x", focus: "", level: "some", rubric: "physical" });
  assert.ok(picked.ok && picked.value.rubric === "physical");
  const none = validateInput({ skill: "x", focus: "", level: "some", rubric: "bogus" });
  assert.ok(none.ok && none.value.rubric === undefined);
  assert.match(feedbackInstructions(rubricForKind("creative"), true), /Never diagnose/);
  const [old, next] = normalizeEntries([entry(), entry({ id: "e2", sinceLast: "Better." })]);
  assert.equal(old.sinceLast, undefined);
  assert.equal(next.sinceLast, "Better.");
});
