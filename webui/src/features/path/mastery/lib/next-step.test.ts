import test from "node:test";
import assert from "node:assert/strict";
import type { Exam, Field, Miss, Topic } from "../types";
import { fieldProgress, nextStep, reasonFor } from "./next-step";

const TODAY = "2026-03-10";
const topic = (id: string, over: Partial<Topic> = {}): Topic => ({ id, title: `Topic ${id}`, level: 0, pendingDay: null, lastPassed: null, lastExamined: null, ...over });
const field = (over: Partial<Field> = {}): Field => ({ id: "f1", name: "Maritime insurance", topics: [], sources: [], misses: [], exam: null, last: null, room: null, report: null, ...over });
const miss = (over: Partial<Miss> = {}): Miss => ({ id: "m1", topicId: "a", wrong: "w", right: "r", sure: false, day: "2026-03-01", fixedDay: null, ...over });

test("no topics: the next step is to draft them", () => {
  const step = nextStep(field(), TODAY);
  assert.equal(step.kind, "draft");
  assert.equal(step.action, "Draft my topics");
  assert.match(step.body, /Maritime insurance/);
});

test("an open exam comes before anything else", () => {
  const exam: Exam = { id: "e1", topicId: "a", level: 1, recheck: false, turns: [{ question: "Q?", answer: "" }] };
  const step = nextStep(field({ topics: [topic("a")], exam }), TODAY);
  assert.equal(step.kind, "resume");
  assert.equal(step.title, "Finish your exam on Topic a");
  assert.match(step.body, /Question 1 of 1/);
});

test("a certain mistake makes that topic the next step, with the reason", () => {
  const step = nextStep(field({ topics: [topic("a", { level: 2 }), topic("b")], misses: [miss({ topicId: "a", sure: true })] }), TODAY);
  assert.equal(step.kind, "examine");
  assert.equal(step.title, "Next: Topic a");
  assert.match(step.body, /certain/);
});

test("after a verdict the button says Next question", () => {
  const field1 = field({ topics: [topic("a")], last: { examId: "e0" } as Field["last"] });
  assert.equal(nextStep(field1, TODAY).action, "Next question");
  assert.equal(nextStep(field({ topics: [topic("a")] }), TODAY).action, "Examine me on my weakest spot");
});

test("reasons follow the same order as the weakest-spot pick", () => {
  const f = field({ topics: [topic("a")] });
  assert.match(reasonFor(topic("a"), f, TODAY), /Not proven yet/);
  assert.match(reasonFor(topic("a", { level: 1, lastPassed: "2026-01-01" }), f, TODAY), /due for a check/);
  assert.match(reasonFor(topic("a", { level: 1, pendingDay: "2026-03-01" }), f, TODAY), /later day/);
  assert.match(reasonFor(topic("a", { level: 5 }), f, "2026-03-10"), /Fully proven|recheck/);
});

test("progress counts levels, open mistakes and due checks", () => {
  const f = field({
    topics: [topic("a", { level: 2, lastPassed: "2026-01-01" }), topic("b", { level: 1 })],
    misses: [miss({ id: "x" }), miss({ id: "y", fixedDay: "2026-03-02" })],
  });
  assert.deepEqual(fieldProgress(f, TODAY), { levels: 3, maxLevels: 10, topics: 2, openMistakes: 1, due: 1 });
});
