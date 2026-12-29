/** Run via: node /tmp/opencode/run-test.cjs src/features/career/lib/career-rules.test.ts (from webui/) */
import assert from "node:assert/strict";
import { test } from "node:test";
import { CAREER_LIMITS, EMPTY_CV, type Application, type Target } from "../types";
import { choose, OPTIONS } from "./chooser";
import { cvMarkdown, followUpsDue, interviewFocus, leftToDo, normalizeCareer, toolFor } from "./board";

const app = (patch: Partial<Application>): Application => ({
  id: "a",
  company: "Example Co",
  role: "Clerk",
  status: "applied",
  appliedOn: "2026-01-01",
  followUpOn: "",
  asked: "",
  wentWell: "",
  hard: "",
  ...patch,
});

const target = (skills: Target["skills"]): Target => ({ id: "t", role: "Clerk", skills });

test("left to do: skills the user cannot show yet are counted against the total", () => {
  const skills = [
    { id: "1", name: "Excel", status: "show" as const, proof: "" },
    { id: "2", name: "Typing", status: "learning" as const, proof: "" },
    { id: "3", name: "Phones", status: "missing" as const, proof: "" },
  ];
  const cv = { ...EMPTY_CV, name: "Sam", summary: "Calm." };
  assert.deepEqual(leftToDo(target(skills), cv, 1), ["2 of 3 skills you cannot show yet."]);
});

test("left to do: a job with no skills asks for them", () => {
  assert.deepEqual(leftToDo(target([]), { ...EMPTY_CV, name: "Sam", summary: "Calm." }, 1), ["Add the skills the job asks for."]);
});

test("left to do: a CV needs a name and at least one section", () => {
  const cases: [Partial<typeof EMPTY_CV>, boolean][] = [
    [{ name: "Sam" }, true],
    [{ summary: "Calm." }, true],
    [{ name: "Sam", summary: "Calm." }, false],
    [{ name: "Sam", experience: "Stall" }, false],
    [{ name: "Sam", education: "Course" }, false],
  ];
  for (const [patch, expectFill] of cases) {
    const items = leftToDo(target([{ id: "1", name: "Excel", status: "show", proof: "" }]), { ...EMPTY_CV, ...patch }, 1);
    assert.equal(items.includes("Fill in your CV."), expectFill, JSON.stringify(patch));
  }
});

test("left to do: no interview yet keeps the interview step on the list", () => {
  const ready = { ...EMPTY_CV, name: "Sam", summary: "Calm." };
  assert.deepEqual(leftToDo(target([{ id: "1", name: "Excel", status: "show", proof: "" }]), ready, 0), ["Finish one mock interview and save it to a profile."]);
});

test("follow-ups: due on or before the day, and only for open applications", () => {
  const cases: [Partial<Application>, boolean][] = [
    [{ followUpOn: "2026-03-10", status: "saved" }, true],
    [{ followUpOn: "2026-03-10", status: "interview" }, true],
    [{ followUpOn: "2026-03-11", status: "applied" }, false],
    [{ followUpOn: "", status: "applied" }, false],
    [{ followUpOn: "2026-03-10", status: "offer" }, false],
    [{ followUpOn: "2026-03-10", status: "closed" }, false],
  ];
  for (const [patch, due] of cases) {
    assert.equal(followUpsDue([app(patch)], "2026-03-10").length === 1, due, JSON.stringify(patch));
  }
});

test("tool routing: each kind of skill is sent to its practice page, anything else to projects", () => {
  const cases: [string, string][] = [
    ["Salary talks", "/communicate/negotiation"],
    ["Sales", "/communicate/negotiation"],
    ["Public speaking", "/communicate/extempore"],
    ["Team lead", "/communicate/real-situations"],
    ["Mock interview practice", "/work/interview"],
    ["Business English writing", "/linguistic"],
    ["Coding", "/work/projects"],
  ];
  for (const [skill, href] of cases) assert.equal(toolFor(skill).href, href, skill);
});

test("interview focus: empty notes give no prompt, and the text is capped", () => {
  assert.equal(interviewFocus(app({})), "");
  assert.equal(interviewFocus(app({ hard: "Timing" })), "What was hard: Timing");
  assert.equal(interviewFocus(app({ asked: "x".repeat(3000) })).length, 2000);
});

test("cv: a section with only spaces is left out, and unknown ids are ignored", () => {
  const text = cvMarkdown({ ...EMPTY_CV, name: "  Sam  ", experience: "   ", include: ["missing"] }, [], [{ id: "1", text: "Ran a stall" }]);
  assert.equal(text, "# Sam");
});

test("cv: a skill list with items is listed under Skills", () => {
  const text = cvMarkdown({ ...EMPTY_CV, name: "Sam" }, ["Excel", "Phones"], []);
  assert.match(text, /## Skills\n\n- Excel\n- Phones/);
});

test("normalize: a target keeps exactly the maximum number of skills and drops one more", () => {
  const skill = (n: number) => ({ id: `s${n}`, name: `Skill ${n}`, status: "show", proof: "" });
  const atLimit = { id: "ok", role: "Clerk", skills: Array.from({ length: CAREER_LIMITS.skills }, (_, n) => skill(n)) };
  const overLimit = { id: "bad", role: "Clerk", skills: Array.from({ length: CAREER_LIMITS.skills + 1 }, (_, n) => skill(n)) };
  assert.equal(normalizeCareer({ targets: [atLimit, overLimit] }).targets.length, 1);
});

test("normalize: an application with an impossible date is dropped, not kept with a bad day", () => {
  const good = app({ id: "good", followUpOn: "2026-02-01" });
  const bad = { ...app({ id: "bad" }), followUpOn: "2026-13-40" };
  assert.deepEqual(normalizeCareer({ applications: [good, bad] }).applications.map((item) => item.id), ["good"]);
});

test("chooser: with no interest picked, the three ideas come from the ones that cost nothing and fit the time", () => {
  const picks = choose([], 3, false);
  for (const option of picks) assert.equal(option.costs, false, `${option.name} costs money`);
});

test("chooser: when the user cannot spend, a paid option is not offered even for a matching interest", () => {
  const picks = choose(["hands"], 3, false);
  assert.equal(picks.length, 3);
  for (const option of picks) assert.equal(option.costs, false, `${option.name} costs money`);
});

test("chooser: when the user can spend, a matching paid option may be offered", () => {
  const picks = choose(["hands"], 5, true);
  assert.ok(picks.some((option) => option.interest === "hands"));
  assert.equal(picks.length, 3);
});

test("chooser: every option has a trial and a positive weekly time", () => {
  for (const option of OPTIONS) {
    assert.ok(option.trial.length > 0, option.name);
    assert.ok(option.hours > 0, option.name);
  }
});
