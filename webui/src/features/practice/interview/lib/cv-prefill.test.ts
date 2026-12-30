/**
 * Tests for filling the interview setup from the CV.
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/practice/interview/lib/cv-prefill.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_CV, type Cv } from "@/features/career/types";
import { CV_EXPERIENCE_LIMIT, cvPrefill } from "./cv-prefill";

function cv(overrides: Partial<Cv>): Cv {
  return { ...EMPTY_CV, ...overrides };
}

test("returns null when there is no CV or it has no summary or experience", () => {
  assert.equal(cvPrefill(null), null);
  assert.equal(cvPrefill(undefined), null);
  assert.equal(cvPrefill(cv({ name: "Sam" })), null);
  assert.equal(cvPrefill(cv({ summary: "   ", experience: "" })), null);
});

test("joins the summary and experience and trims the name", () => {
  const result = cvPrefill(cv({ name: "  Sam Lee ", summary: "Backend engineer.", experience: "Led a payments move." }));
  assert.deepEqual(result, { name: "Sam Lee", experience: "Backend engineer.\n\nLed a payments move." });
});

test("uses only the experience when the summary is blank", () => {
  assert.equal(cvPrefill(cv({ summary: "", experience: "Two years on APIs." }))?.experience, "Two years on APIs.");
});

test("keeps the experience within the setup limit and does not split a word", () => {
  const long = Array.from({ length: 400 }, (_, i) => `word${i}`).join(" ");
  const result = cvPrefill(cv({ experience: long }));
  assert.ok(result);
  assert.ok(result.experience.length <= CV_EXPERIENCE_LIMIT);
  const last = result.experience.split(" ").at(-1) ?? "";
  assert.match(last, /^word\d+$/);
});
