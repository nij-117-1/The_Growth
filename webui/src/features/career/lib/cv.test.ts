import assert from "node:assert/strict";
import { test } from "node:test";
import { CAREER_LIMITS, CvSchema, EMPTY_CV, type Cv, type Evidence } from "../types";
import { cvMarkdown, normalizeCareer } from "./board";

const evidence: Evidence[] = [
  { id: "k1", text: "Course: First aid (2024)" },
  { id: "m1", text: "Ran the Saturday stall alone" },
  { id: "m2", text: "Not chosen" },
];

test("an empty CV is only the fallback heading", () => {
  assert.equal(cvMarkdown(EMPTY_CV, [], []), "# Your name");
});

test("a blank or spaced-out name falls back, a real name is trimmed", () => {
  assert.equal(cvMarkdown({ ...EMPTY_CV, name: "   " }, [], []), "# Your name");
  assert.equal(cvMarkdown({ ...EMPTY_CV, name: "  Alex Example  " }, [], []), "# Alex Example");
});

test("sections appear only when they have text", () => {
  const cases: { label: string; cv: Partial<Cv>; skills: string[]; present: RegExp[]; absent: RegExp[] }[] = [
    { label: "summary only", cv: { summary: "  Clerk, seeking shop work.  " }, skills: [], present: [/^# Your name\n\nClerk, seeking shop work\.$/], absent: [/## /] },
    { label: "whitespace experience", cv: { experience: "   \n " }, skills: [], present: [], absent: [/## Experience/] },
    { label: "experience", cv: { experience: "Cashier, Corner Shop, 2020-2022" }, skills: [], present: [/## Experience\n\nCashier, Corner Shop, 2020-2022/], absent: [/## Skills/] },
    { label: "education", cv: { education: "Level 2 Maths" }, skills: [], present: [/## Education and training\n\nLevel 2 Maths/], absent: [/## Experience/] },
    { label: "skills", cv: {}, skills: ["Excel", "Phone manner"], present: [/## Skills\n\n- Excel\n- Phone manner/], absent: [] },
  ];
  for (const item of cases) {
    const text = cvMarkdown({ ...EMPTY_CV, ...item.cv }, item.skills, []);
    for (const pattern of item.present) assert.match(text, pattern, item.label);
    for (const pattern of item.absent) assert.doesNotMatch(text, pattern, item.label);
  }
});

test("only ticked work appears, in the order it was recorded", () => {
  const text = cvMarkdown({ ...EMPTY_CV, include: ["m1", "k1", "missing-id"] }, [], evidence);
  assert.match(text, /## Work I can show\n\n- Course: First aid \(2024\)\n- Ran the Saturday stall alone/);
  assert.doesNotMatch(text, /Not chosen/);
  assert.doesNotMatch(text, /missing-id/);
});

test("no ticked work means no work section", () => {
  assert.doesNotMatch(cvMarkdown(EMPTY_CV, [], evidence), /Work I can show/);
});

test("a whole CV keeps its sections in the agreed order", () => {
  const text = cvMarkdown(
    { name: "Alex Example", contact: "alex@example.com", summary: "Summary.", experience: "Exp.", education: "Edu.", include: ["k1"] },
    ["Excel"],
    evidence,
  );
  const order = ["# Alex Example", "alex@example.com", "Summary.", "## Skills", "## Experience", "## Work I can show", "## Education and training"];
  let at = -1;
  for (const part of order) {
    const next = text.indexOf(part);
    assert.ok(next > at, `"${part}" should come after the previous section`);
    at = next;
  }
});

test("CV input limits: valid values pass, invalid or oversized ones are refused", () => {
  const base = { name: "", contact: "", summary: "", experience: "", education: "", include: [] };
  const cases: { label: string; input: unknown; ok: boolean }[] = [
    { label: "empty CV", input: base, ok: true },
    { label: "name trimmed", input: { ...base, name: "  Alex  " }, ok: true },
    { label: "summary at the limit", input: { ...base, summary: "x".repeat(CAREER_LIMITS.cv) }, ok: true },
    { label: "summary over the limit", input: { ...base, summary: "x".repeat(CAREER_LIMITS.cv + 1) }, ok: false },
    { label: "name over the short limit", input: { ...base, name: "x".repeat(CAREER_LIMITS.short + 1) }, ok: false },
    { label: "100 included ids", input: { ...base, include: Array.from({ length: 100 }, (_, i) => `id${i}`) }, ok: true },
    { label: "101 included ids", input: { ...base, include: Array.from({ length: 101 }, (_, i) => `id${i}`) }, ok: false },
    { label: "empty included id", input: { ...base, include: [""] }, ok: false },
    { label: "missing include list", input: { name: "", contact: "", summary: "", experience: "", education: "" }, ok: false },
    { label: "not an object", input: "Alex", ok: false },
  ];
  for (const item of cases) {
    assert.equal(CvSchema.safeParse(item.input).success, item.ok, item.label);
  }
});

test("a damaged stored CV is replaced by an empty one, the rest of the career data is kept", () => {
  const doc = normalizeCareer({ cv: { name: 5 }, targets: [], applications: [] });
  assert.deepEqual(doc.cv, EMPTY_CV);
  const kept = normalizeCareer({ cv: { ...EMPTY_CV, name: "Alex" } });
  assert.equal(kept.cv.name, "Alex");
});
