import { test } from "node:test";
import assert from "node:assert/strict";
import { stripCodeFence, drawioShapeError, explainMermaidError } from "./code";

test("stripCodeFence: a fenced Mermaid block is unwrapped", () => {
  assert.equal(stripCodeFence("```mermaid\nflowchart TD\n  A --> B\n```"), "flowchart TD\n  A --> B");
});

test("stripCodeFence: plain code with no fence is returned trimmed", () => {
  assert.equal(stripCodeFence("  graph LR\n  A --> B  \n"), "graph LR\n  A --> B");
});

test("stripCodeFence: XML starting with < is returned as-is, even if it mentions backticks", () => {
  const xml = "<mxfile><diagram>```x```</diagram></mxfile>";
  assert.equal(stripCodeFence(xml), xml);
});

test("stripCodeFence: empty input gives an empty string", () => {
  assert.equal(stripCodeFence("   "), "");
});

const drawioCases: Array<[string, string, boolean]> = [
  ["mxfile root", "<mxfile host=\"x\"><diagram/></mxfile>", true],
  ["mxGraphModel root", "<mxGraphModel><root/></mxGraphModel>", true],
  ["mxGraphModel with no attributes after name", "<mxGraphModel>", true],
  ["plain text", "flowchart TD", false],
  ["other XML element", "<svg></svg>", false],
  ["name only as a prefix of another tag", "<mxfileX></mxfileX>", false],
];

for (const [name, xml, ok] of drawioCases) {
  test(`drawioShapeError: ${name}`, () => {
    assert.equal(drawioShapeError(xml) === null, ok);
  });
}

test("drawioShapeError: missing element gives a plain message", () => {
  assert.equal(drawioShapeError("nope"), "The code has no <mxfile> or <mxGraphModel> element.");
});

test("explainMermaidError: missing diagram type gives a hint", () => {
  const info = explainMermaidError("No diagram type detected matching given configuration", "A --> B");
  assert.match(info.summary, /first line must name the diagram type/);
  assert.equal(info.line, undefined);
});

test("explainMermaidError: reported line is shown with its trimmed text", () => {
  const code = "flowchart TD\n  A --> B\n  C[ --> D";
  const info = explainMermaidError("Parse error on line 3: unexpected token", code);
  assert.equal(info.summary, "Mermaid could not read the code near line 3.");
  assert.deepEqual(info.line, { number: 3, text: "C[ --> D" });
});

test("explainMermaidError: a lexical error is treated the same as a parse error", () => {
  const info = explainMermaidError("Lexical error on line 2", "graph TD\n  A ~ B");
  assert.equal(info.line?.number, 2);
  assert.equal(info.line?.text, "A ~ B");
});

test("explainMermaidError: a line past the end is clamped to the last line", () => {
  const info = explainMermaidError("Parse error on line 99", "graph TD\n  A --> B\n\n");
  assert.equal(info.line?.number, 2);
  assert.equal(info.line?.text, "A --> B");
});

test("explainMermaidError: unknown error gives a generic summary without a line", () => {
  const info = explainMermaidError("something odd happened", "graph TD");
  assert.deepEqual(info, { summary: "Mermaid could not read this code." });
});

test("explainMermaidError: line 0 is not treated as a line number", () => {
  const info = explainMermaidError("Parse error on line 0", "graph TD");
  assert.equal(info.line, undefined);
  assert.equal(info.summary, "Mermaid could not read this code.");
});
