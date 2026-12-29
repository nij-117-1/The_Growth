import { test } from "node:test";
import assert from "node:assert/strict";
import { titleFromFirstWords } from "./title";
import type { TranscriptSession } from "../types";

const session = (title: string, texts: string[]): TranscriptSession => ({
  id: "ses-1",
  title,
  createdAt: "2026-12-29T10:00:00.000Z",
  updatedAt: "2026-12-29T10:00:00.000Z",
  notes: null,
  segments: texts.map((text, index) => ({ index, text, language: null, createdAt: "2026-12-29T10:00:00.000Z" })),
});

const AUTO = "Session 29 Dec 2026, 10:00";

test("happy path: an automatic title becomes the first spoken words", () => {
  assert.equal(titleFromFirstWords(session(AUTO, ["Plan the quarterly review"])), "Plan the quarterly review");
});

test("whitespace in the first words is tidied", () => {
  assert.equal(titleFromFirstWords(session(AUTO, ["  Notes   from\n the call "])), "Notes from the call");
});

test("a title the user set is never replaced", () => {
  assert.equal(titleFromFirstWords(session("Maths lecture 3", ["Something else"])), "Maths lecture 3");
});

test("empty state: no segments yet keeps the automatic title", () => {
  assert.equal(titleFromFirstWords(session(AUTO, [])), AUTO);
});

test("a first segment with only a marker or blanks keeps the automatic title", () => {
  for (const text of ["   ", "__random__", "random"]) {
    assert.equal(titleFromFirstWords(session(AUTO, [text])), AUTO, JSON.stringify(text));
  }
});

test("boundary: an automatic-looking title with a different shape is treated as user-set", () => {
  const notAuto = ["Session 29 Dec 2026", "Session 29 Dec 2026, 10:0", "session 29 Dec 2026, 10:00"];
  for (const title of notAuto) {
    assert.equal(titleFromFirstWords(session(title, ["Hello world"])), title, title);
  }
});

test("boundary: a very long first sentence is cut to a short name", () => {
  const long = "word ".repeat(40).trim();
  const name = titleFromFirstWords(session(AUTO, [long]));
  assert.ok(name.length <= 60, `got ${name.length} characters`);
  assert.ok(name.endsWith("…"));
});
