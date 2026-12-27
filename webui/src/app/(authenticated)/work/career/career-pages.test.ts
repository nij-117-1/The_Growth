/** Checks the pure logic behind the Career pages. Run from webui/: node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/app/(authenticated)/work/career/career-pages.test.ts')" */
import assert from "node:assert/strict";
import { test } from "node:test";
import { cvMarkdown, leftToDo, normalizeCareer } from "@/features/career/lib/board";
import { choose } from "@/features/career/lib/chooser";
import { EMPTY_CV, type Target } from "@/features/career/types";

const target: Target = { id: "t", role: "Office assistant", skills: [{ id: "s", name: "Excel", status: "show", proof: "Budget sheet" }] };

test("happy path: a finished board and CV leave nothing to do", () => {
  const cv = { ...EMPTY_CV, name: "Sam", summary: "Organised and calm." };
  assert.deepEqual(leftToDo(target, cv, 1), []);
});

test("empty state: a new user is told the first three steps", () => {
  assert.deepEqual(leftToDo(null, EMPTY_CV, 0), ["Name the job you want.", "Fill in your CV.", "Finish one mock interview and save it to a profile."]);
});

test("happy path: the CV holds only the work the user ticked", () => {
  const text = cvMarkdown({ ...EMPTY_CV, name: "Sam", include: ["keep"] }, ["Excel"], [
    { id: "keep", text: "Ran a stall" },
    { id: "other", text: "Not ticked" },
  ]);
  assert.match(text, /- Ran a stall/);
  assert.doesNotMatch(text, /Not ticked/);
});

test("empty state: a CV with nothing typed gives a placeholder name and no sections", () => {
  assert.equal(cvMarkdown(EMPTY_CV, [], []), "# Your name");
});

test("error path: a board that is not an object loads as an empty board", () => {
  assert.deepEqual(normalizeCareer(null), { targets: [], applications: [], cv: EMPTY_CV });
  assert.deepEqual(normalizeCareer("broken"), { targets: [], applications: [], cv: EMPTY_CV });
});

test("error path: a damaged record is dropped and the good ones are kept", () => {
  const doc = normalizeCareer({ targets: [target, { id: "bad" }], cv: { name: 42 } });
  assert.equal(doc.targets.length, 1);
  assert.deepEqual(doc.cv, EMPTY_CV);
});

test("chooser: the chosen interest comes first and exactly three are shown", () => {
  const picks = choose(["words"], 3, true);
  assert.equal(picks.length, 3);
  assert.equal(picks[0].interest, "words");
});

test("chooser: with no interest picked, three ideas still come back", () => {
  assert.equal(choose([], 3, false).length, 3);
});
