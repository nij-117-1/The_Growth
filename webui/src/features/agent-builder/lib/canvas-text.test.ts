import { test } from "node:test";
import assert from "node:assert/strict";
import { canvasMessage, canvasOn, readSection, sectionsOf, trimOldCanvasText } from "./canvas-text";

const DOC = "intro\n# A\none\n## B\ntwo\n```\n# not a heading\n```\n# C\nthree";

test("sections skip fenced code", () => {
  assert.deepEqual(sectionsOf(DOC).map((s) => s.heading), ["", "A", "B", "C"]);
});

test("a section includes its subsections", () => {
  assert.match(readSection(DOC, "## a") ?? "", /two/);
  assert.doesNotMatch(readSection(DOC, "A") ?? "", /three/);
  assert.equal(readSection(DOC, "missing"), null);
});

test("the chat choice wins over the agent default", () => {
  assert.equal(canvasOn({ canvas: false }, true), false);
  assert.equal(canvasOn({}, true), true);
  assert.equal(canvasOn(null, undefined), false);
});

test("long documents are outlined", () => {
  const text = canvasMessage({ version: 2, content: `# T\n${"x".repeat(5000)}` });
  assert.match(text, /canvas_outline/);
  assert.doesNotMatch(text, /xxxxx/);
});

test("only earlier turns lose their document text", () => {
  const call = { role: "assistant", content: [{ type: "tool-call", toolName: "canvas_write", input: { content: "doc", baseVersion: 0 } }] };
  const out = trimOldCanvasText([{ role: "user", content: [] }, call, { role: "user", content: [] }, call]);
  assert.doesNotMatch(JSON.stringify(out[1]), /"doc"/);
  assert.match(JSON.stringify(out[3]), /"doc"/);
});
