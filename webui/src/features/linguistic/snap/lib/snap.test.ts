import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanSnap, linesAsText, snapNextStep, type SnapResult } from "./snap";

const line = (original: string) => ({ original, reading: "", meaning: "m", action: "", uncertain: false });
const term = (text: string) => ({ text, reading: "", meaning: "m" });
const base: SnapResult = {
  readability: "clear", unreadableNote: "", textIsTarget: true, kind: "Sign", summary: "s", action: "",
  lines: [], words: [], objects: [],
};

test("an unreadable mark makes the line and the photo uncertain", () => {
  const out = cleanSnap({ ...base, lines: [line("出口"), line("[?]円"), line("  ")] });
  assert.equal(out.lines.length, 2);
  assert.equal(out.lines[1].uncertain, true);
  assert.equal(out.readability, "partial");
});

test("unreadable words are not offered for saving", () => {
  const out = cleanSnap({ ...base, words: [{ text: "[?]口", reading: "", meaning: "m" }] });
  assert.equal(out.words.length, 0);
});

test("a clear photo with only readable lines keeps its readability", () => {
  const out = cleanSnap({ ...base, readability: "clear", lines: [line("出口"), line("入口")] });
  assert.equal(out.readability, "clear");
  assert.ok(out.lines.every((l) => l.uncertain === false));
});

test("a line the model marked uncertain stays uncertain and downgrades a clear photo", () => {
  const out = cleanSnap({ ...base, lines: [{ ...line("出口"), uncertain: true }] });
  assert.equal(out.lines[0].uncertain, true);
  assert.equal(out.readability, "partial");
});

test("readability 'none' is never upgraded or changed by cleaning", () => {
  const out = cleanSnap({ ...base, readability: "none", lines: [line("出口")] });
  assert.equal(out.readability, "none");
});

test("blank and whitespace-only lines are dropped", () => {
  const out = cleanSnap({ ...base, lines: [line(""), line("   "), line("\t\n"), line("出口")] });
  assert.deepEqual(out.lines.map((l) => l.original), ["出口"]);
});

test("lines are capped at 40 in reading order", () => {
  const many = Array.from({ length: 55 }, (_, i) => line(`行${i}`));
  const out = cleanSnap({ ...base, lines: many });
  assert.equal(out.lines.length, 40);
  assert.equal(out.lines[0].original, "行0");
  assert.equal(out.lines[39].original, "行39");
});

const limits: { name: "words" | "objects"; max: number }[] = [
  { name: "words", max: 8 },
  { name: "objects", max: 6 },
];
for (const { name, max } of limits) {
  test(`${name} are capped at ${max}`, () => {
    const items = Array.from({ length: max + 4 }, (_, i) => term(`語${i}`));
    const out = cleanSnap({ ...base, [name]: items });
    assert.equal(out[name].length, max);
    assert.equal(out[name][0].text, "語0");
  });
}

test("terms with blank text or [?] are removed from both lists", () => {
  const out = cleanSnap({
    ...base,
    words: [term("  "), term("[?]"), term("駅")],
    objects: [term(""), term("電車[?]"), term("バス")],
  });
  assert.deepEqual(out.words.map((t) => t.text), ["駅"]);
  assert.deepEqual(out.objects.map((t) => t.text), ["バス"]);
});

test("an empty result stays empty and keeps its other fields", () => {
  const out = cleanSnap({ ...base, readability: "none", kind: "", summary: "", unreadableNote: "No text" });
  assert.deepEqual(out.lines, []);
  assert.deepEqual(out.words, []);
  assert.deepEqual(out.objects, []);
  assert.equal(out.unreadableNote, "No text");
  assert.equal(out.textIsTarget, true);
});

test("the next step names what is still missing, in order", () => {
  assert.equal(snapNextStep({ pairChosen: false, hasPhoto: false }), "Next: choose a language pair.");
  assert.equal(snapNextStep({ pairChosen: false, hasPhoto: true }), "Next: choose a language pair.");
  assert.equal(snapNextStep({ pairChosen: true, hasPhoto: false }), "Next: take a photo or choose one.");
  assert.equal(snapNextStep({ pairChosen: true, hasPhoto: true }), "");
});

test("copied lines keep each line with its reading and meaning, and skip empty parts", () => {
  const text = linesAsText([
    { original: "出口", reading: "deguchi", meaning: "exit" },
    { original: "  ", reading: "", meaning: "" },
    { original: "入口", reading: "", meaning: "entrance" },
  ]);
  assert.equal(text, "出口\ndeguchi\nexit\n\n入口\nentrance");
});

test("copying no lines gives an empty string", () => {
  assert.equal(linesAsText([]), "");
});
