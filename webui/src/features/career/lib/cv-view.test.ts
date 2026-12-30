import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_CV, type Cv, type Evidence } from "../types";
import { cvChecklist, cvIsBlank, cvSections } from "./cv-view";

const evidence: Evidence[] = [
  { id: "k1", text: "Course: First aid (2024)" },
  { id: "m1", text: "Ran the Saturday stall alone" },
];

const full: Cv = {
  name: "Alex Example",
  contact: "alex@example.com",
  summary: "Warehouse worker.",
  experience: "Stock assistant, 2021 to 2024",
  education: "",
  include: ["m1"],
};

test("a new CV is blank; one typed field or one ticked item is not", () => {
  assert.equal(cvIsBlank(EMPTY_CV), true);
  assert.equal(cvIsBlank({ ...EMPTY_CV, name: "   " }), true);
  assert.equal(cvIsBlank({ ...EMPTY_CV, contact: "x" }), false);
  assert.equal(cvIsBlank({ ...EMPTY_CV, include: ["k1"] }), false);
});

test("a new CV lists every step, with the right place to fix each", () => {
  const items = cvChecklist(EMPTY_CV, [], []);
  assert.deepEqual(
    items.map((item) => item.key),
    ["name", "contact", "summary", "history", "skills", "work"],
  );
  assert.equal(items.find((item) => item.key === "name")?.href, "#cv-name");
  assert.equal(items.find((item) => item.key === "skills")?.href, "/work/career");
  assert.equal(items.find((item) => item.key === "work")?.href, "/path/known");
});

test("whitespace-only fields still count as missing", () => {
  const keys = cvChecklist({ ...full, name: "  ", summary: "\n" }, ["Excel"], evidence).map((item) => item.key);
  assert.deepEqual(keys, ["name", "summary"]);
});

test("education alone is enough for the history step", () => {
  const keys = cvChecklist({ ...full, experience: "", education: "Level 2 Maths" }, ["Excel"], evidence).map((item) => item.key);
  assert.equal(keys.includes("history"), false);
});

test("a ticked id that no longer exists does not count as shown work", () => {
  const items = cvChecklist({ ...full, include: ["gone"] }, ["Excel"], evidence);
  assert.equal(items.find((item) => item.key === "work")?.href, "#cv-work");
});

test("a finished CV with skills and ticked work has nothing left to do", () => {
  assert.deepEqual(cvChecklist(full, ["Excel"], evidence), []);
});

test("sections keep the CV text trimmed and show only ticked work, in recorded order", () => {
  const view = cvSections({ ...full, name: "  Alex  ", include: ["m1", "k1", "missing"] }, ["Excel"], evidence);
  assert.equal(view.name, "Alex");
  assert.deepEqual(view.skills, ["Excel"]);
  assert.deepEqual(view.work, ["Course: First aid (2024)", "Ran the Saturday stall alone"]);
  assert.equal(view.education, "");
});
