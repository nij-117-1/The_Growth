import assert from "node:assert/strict";
import { test } from "node:test";
import { filterAgents } from "./agent-filter";

interface Row {
  name: string;
  description: string;
  on: boolean;
}

const rows: Row[] = [
  { name: "Quiz Master", description: "Quizzes you with MCQs", on: true },
  { name: "Writer", description: "Drafts and reshapes text", on: false },
  { name: "Tutor", description: "Teaches any topic step by step", on: true },
];
const isOn = (row: Row) => row.on;
const names = (list: Row[]) => list.map((row) => row.name);

test("an empty query and All keep every agent in order", () => {
  assert.deepEqual(names(filterAgents(rows, "", "all", isOn)), ["Quiz Master", "Writer", "Tutor"]);
  assert.deepEqual(names(filterAgents(rows, "   ", "all", isOn)), ["Quiz Master", "Writer", "Tutor"]);
});

test("On and Off split by the on-state", () => {
  assert.deepEqual(names(filterAgents(rows, "", "on", isOn)), ["Quiz Master", "Tutor"]);
  assert.deepEqual(names(filterAgents(rows, "", "off", isOn)), ["Writer"]);
});

test("search matches the name or the description, ignoring case and surrounding spaces", () => {
  assert.deepEqual(names(filterAgents(rows, "  WRITER ", "all", isOn)), ["Writer"]);
  assert.deepEqual(names(filterAgents(rows, "step by", "all", isOn)), ["Tutor"]);
});

test("search and the on-filter combine", () => {
  assert.deepEqual(names(filterAgents(rows, "quiz", "off", isOn)), []);
  assert.deepEqual(names(filterAgents(rows, "t", "on", isOn)), ["Quiz Master", "Tutor"]);
});

test("the on-state comes from the caller, so optimistic or renamed fields work", () => {
  const renamed = rows.map((row) => ({ title: row.name, note: row.description, live: row.on }));
  const hits = filterAgents(renamed.map((row) => ({ name: row.title, description: row.note, live: row.live })), "", "off", (row) => row.live);
  assert.deepEqual(hits.map((row) => row.name), ["Writer"]);
});
