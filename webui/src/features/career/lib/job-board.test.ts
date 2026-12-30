/** Checks the Job board helpers. Run from webui/: node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/career/lib/job-board.test.ts')" */
import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_CV, type Application, type Target } from "../types";
import { nextStep, pipeline, skillProgress } from "./job-board";

const done = { ...EMPTY_CV, name: "Sam", summary: "Organised and calm." };
const job = (skills: Target["skills"]): Target => ({ id: "t", role: "Office assistant", skills });
const app = (id: string, status: Application["status"]): Application => ({
  id,
  company: "Co",
  role: "Helper",
  status,
  appliedOn: "",
  followUpOn: "",
  asked: "",
  wentWell: "",
  hard: "",
});

test("empty state: a new user is sent to the job title box first", () => {
  assert.deepEqual(nextStep(null, EMPTY_CV, 0), { text: "Name the job you want.", cta: "Add a job", href: "#job-title" });
});

test("error path: a job with no skills points at the skills section, not a dead link", () => {
  assert.deepEqual(nextStep(job([]), done, 1), { text: "Add the skills the job asks for.", cta: "Add a skill", href: "#targets" });
});

test("happy path: an open skill links to the practice tool that fits it", () => {
  const step = nextStep(job([{ id: "s", name: "Interview answers", status: "missing", proof: "" }]), done, 1);
  assert.equal(step?.href, "/work/interview");
  assert.equal(step?.cta, "Open Mock interview");
  assert.match(step?.text ?? "", /1 of 1 skills you cannot show yet\. Start with Interview answers\./);
});

test("happy path: with every skill shown, the CV comes next", () => {
  const ready = job([{ id: "s", name: "Excel", status: "show", proof: "Budget sheet" }]);
  assert.deepEqual(nextStep(ready, EMPTY_CV, 1), { text: "Fill in your CV.", cta: "Open my CV", href: "/work/career/cv" });
});

test("happy path: with the CV done and no interview yet, the interview comes next", () => {
  const ready = job([{ id: "s", name: "Excel", status: "show", proof: "Budget sheet" }]);
  assert.equal(nextStep(ready, done, 0)?.href, "/work/interview");
});

test("happy path: a finished board has no next step", () => {
  const ready = job([{ id: "s", name: "Excel", status: "show", proof: "Budget sheet" }]);
  assert.equal(nextStep(ready, done, 2), null);
});

test("pipeline: counts each stage in order and keeps empty stages at zero", () => {
  const counts = pipeline([app("a", "applied"), app("b", "applied"), app("c", "interview")]);
  assert.deepEqual(
    counts.map((stage) => [stage.status, stage.count]),
    [["saved", 0], ["applied", 2], ["interview", 1], ["offer", 0], ["closed", 0]],
  );
});

test("pipeline: an empty board shows five stages, all zero", () => {
  assert.equal(pipeline([]).reduce((total, stage) => total + stage.count, 0), 0);
  assert.equal(pipeline([]).length, 5);
});

test("skill progress: counts only the skills the person can show", () => {
  const progress = skillProgress(job([
    { id: "a", name: "Excel", status: "show", proof: "" },
    { id: "b", name: "Phone manners", status: "learning", proof: "" },
    { id: "c", name: "Stock checks", status: "missing", proof: "" },
  ]));
  assert.deepEqual(progress, { shown: 1, total: 3 });
});
