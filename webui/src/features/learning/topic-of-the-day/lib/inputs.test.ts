// src/features/learning/topic-of-the-day/lib/inputs.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { TOPIC_OF_THE_DAY_DEFAULTS } from "../options";
import { normalizeTopicForm } from "./draft";
import { normalizeTopicOfTheDay } from "./normalize";
import { ABORTED, raceAbort } from "./abort";
import { optionalText, requireText } from "./validate";
import { textList, textOf } from "./text";

test("text readers: trim strings, turn anything else into empty text", () => {
  const cases: [unknown, string][] = [
    ["  Cells  ", "Cells"],
    ["", ""],
    ["   ", ""],
    [42, ""],
    [null, ""],
    [undefined, ""],
    [["a"], ""],
  ];
  for (const [input, expected] of cases) assert.equal(textOf(input), expected, `textOf(${JSON.stringify(input)})`);
});

test("text list: accepts an array or a newline string, drops empty items", () => {
  const cases: [unknown, string[]][] = [
    [[" one ", "", "two"], ["one", "two"]],
    ["first\n\n  second  \n", ["first", "second"]],
    ["", []],
    [undefined, []],
    [{ not: "a list" }, []],
    [[1, null, "kept"], ["kept"]],
  ];
  for (const [input, expected] of cases) assert.deepEqual(textList(input), expected, `textList(${JSON.stringify(input)})`);
});

test("normalizeTopicOfTheDay: missing or wrongly typed model fields become empty values", () => {
  const topic = normalizeTopicOfTheDay({ title: " Cell membrane transport ", keyIdeas: "Diffusion\nOsmosis", tryToday: 5 }, "2026-03-01");
  assert.equal(topic.date, "2026-03-01");
  assert.equal(topic.title, "Cell membrane transport");
  assert.deepEqual(topic.keyIdeas, ["Diffusion", "Osmosis"]);
  assert.equal(topic.tryToday, "");
  assert.equal(topic.whyItMatters, "");
  assert.equal(topic.starterQuestion, "");
});

test("requireText: trims, rejects empty, and enforces the maximum length", () => {
  assert.equal(requireText("  Biology ", "Broader topic", 100), "Biology");
  assert.throws(() => requireText("   ", "Broader topic", 100), { message: "Broader topic is required." });
  assert.equal(requireText("x".repeat(100), "Broader topic", 100).length, 100, "exactly the limit is allowed");
  assert.throws(() => requireText("x".repeat(101), "Broader topic", 100), {
    message: "Broader topic must be 100 characters or fewer.",
  });
});

test("optionalText: empty input becomes undefined, over-long input is rejected", () => {
  assert.equal(optionalText("   ", "Focus", 200), undefined);
  assert.equal(optionalText(" Membranes ", "Focus", 200), "Membranes");
  assert.equal(optionalText("y".repeat(200), "Focus", 200), "y".repeat(200));
  assert.throws(() => optionalText("y".repeat(201), "Focus", 200), { message: "Focus must be 200 characters or fewer." });
});

test("form draft: a saved value is kept only when its type matches the default", () => {
  const restored = normalizeTopicForm(
    { focus: "Membranes", level: 3, context: "Studying for an exam", customInstructions: null },
    TOPIC_OF_THE_DAY_DEFAULTS,
  );
  assert.deepEqual(restored, {
    focus: "Membranes",
    level: TOPIC_OF_THE_DAY_DEFAULTS.level,
    context: "Studying for an exam",
    customInstructions: TOPIC_OF_THE_DAY_DEFAULTS.customInstructions,
  });
});

test("form draft: empty or non-object saved values fall back to the defaults", () => {
  for (const saved of [null, undefined, "draft", ["focus"], 7]) {
    assert.deepEqual(normalizeTopicForm(saved, TOPIC_OF_THE_DAY_DEFAULTS), TOPIC_OF_THE_DAY_DEFAULTS);
  }
});

test("raceAbort: resolves with the value when not aborted", async () => {
  const controller = new AbortController();
  assert.equal(await raceAbort(Promise.resolve("saved"), controller.signal), "saved");
});

test("raceAbort: returns ABORTED when the browser stops waiting first", async () => {
  const controller = new AbortController();
  const late = new Promise<string>((resolve) => setImmediateLike(() => resolve("late")));
  const waiting = raceAbort(late, controller.signal);
  controller.abort();
  assert.equal(await waiting, ABORTED);
});

test("raceAbort: already-aborted signal gives ABORTED and swallows a later error", async () => {
  const controller = new AbortController();
  controller.abort();
  const failing = Promise.reject(new Error("server failed later"));
  assert.equal(await raceAbort(failing, controller.signal), ABORTED);
});

test("raceAbort: a server error before abort is passed on to the caller", async () => {
  const controller = new AbortController();
  await assert.rejects(raceAbort(Promise.reject(new Error("model unavailable")), controller.signal), {
    message: "model unavailable",
  });
});

function setImmediateLike(callback: () => void): void {
  Promise.resolve().then(() => Promise.resolve()).then(callback);
}
