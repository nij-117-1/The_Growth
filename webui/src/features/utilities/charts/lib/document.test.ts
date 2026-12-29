import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDocument, explainChartError, stripCodeFence } from "./document";

const CHART_CDN = "https://cdn.jsdelivr.net/npm/chart.js@4";
const SNIPPET = '<div><canvas id="c"></canvas><script>new Chart(document.getElementById("c"), {});</script></div>';

test("stripCodeFence: a fenced html block is unwrapped", () => {
  assert.equal(stripCodeFence("```html\n<div>x</div>\n```"), "<div>x</div>");
});

test("stripCodeFence: text with no fence is returned trimmed", () => {
  assert.equal(stripCodeFence("  <div>x</div>  \n"), "<div>x</div>");
});

test("stripCodeFence: a fence with no language tag is unwrapped", () => {
  assert.equal(stripCodeFence("```\nconst a = 1;\n```"), "const a = 1;");
});

test("stripCodeFence: HTML starting with < is kept even if it contains backticks", () => {
  const html = "<div>```not a fence```</div>";
  assert.equal(stripCodeFence(html), html);
});

test("stripCodeFence: empty and whitespace-only input give an empty string", () => {
  assert.equal(stripCodeFence(""), "");
  assert.equal(stripCodeFence("   \n  "), "");
});

test("buildDocument: adds the Chart.js CDN script when the snippet does not load it", () => {
  const html = buildDocument(SNIPPET, { bridge: false });
  assert.ok(html.includes(`<script src="${CHART_CDN}" crossorigin="anonymous"></script>`));
});

test("buildDocument: does not load Chart.js twice when the snippet already loads it", () => {
  const withLoader = `<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>\n${SNIPPET}`;
  const html = buildDocument(withLoader, { bridge: false });
  assert.equal(html.includes("cdn.jsdelivr.net/npm/chart.js@4\""), false);
  assert.equal(html.split("chart.umd.min.js").length - 1, 1);
});

test("buildDocument: a Chart.js plugin from a CDN does not count as loading Chart.js", () => {
  const plugin = '<script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2"></script>';
  const html = buildDocument(`${plugin}\n${SNIPPET}`, { bridge: false });
  assert.ok(html.includes(`<script src="${CHART_CDN}" crossorigin="anonymous"></script>`));
});

test("buildDocument: the bridge is only included in the in-app preview", () => {
  const preview = buildDocument(SNIPPET, { bridge: true });
  const download = buildDocument(SNIPPET, { bridge: false });
  assert.ok(preview.includes("chart-preview"));
  assert.ok(preview.includes("touch-action: none"));
  assert.equal(download.includes("chart-preview"), false);
  assert.equal(download.includes("touch-action"), false);
});

test("buildDocument: the bridge script parses as valid JavaScript", () => {
  const preview = buildDocument(SNIPPET, { bridge: true });
  const match = preview.match(/<script>\n([\s\S]*?)\n<\/script>/);
  assert.ok(match, "bridge script block is present");
  assert.doesNotThrow(() => new Function(match[1]));
});

test("buildDocument: the user code is placed in the body and the document is complete", () => {
  const html = buildDocument(SNIPPET, { bridge: false });
  assert.ok(html.startsWith("<!DOCTYPE html>"));
  assert.ok(html.trimEnd().endsWith("</html>"));
  const body = html.slice(html.indexOf("<body>"), html.indexOf("</body>"));
  assert.ok(body.includes(SNIPPET));
});

test("buildDocument: an empty snippet still produces a page with the CDN script", () => {
  const html = buildDocument("", { bridge: false });
  assert.ok(html.includes("<body>"));
  assert.ok(html.includes(CHART_CDN));
});

const ERROR_CASES: Array<[string, string, boolean]> = [
  ["Could not load a script: https://cdn.example.com/x.js", "Chart.js could not be downloaded. Check your connection, then try again.", false],
  ["Cannot use import statement outside a module", "The code tries to import a library, which the preview cannot do.", true],
  ["require is not defined", "The code tries to import a library, which the preview cannot do.", true],
  ["SyntaxError: Unexpected token ')'", "The code has a typing mistake, so the browser cannot read it.", true],
  ["'bar' is not a registered controller.", "The code asks for a chart type or option that Chart.js does not have.", true],
  ["myData is not defined", "The code uses something that does not exist.", true],
  ["The code ran but no chart was drawn.", "The code ran but did not draw a chart.", true],
  ["The code has no <canvas> element.", "The code ran but did not draw a chart.", true],
  ["", "The code stopped with an error.", true],
];

for (const [message, summary, fixable] of ERROR_CASES) {
  test(`explainChartError: "${message || "(empty message)"}" is explained`, () => {
    assert.deepEqual(explainChartError(message), { summary, fixable });
  });
}

test("explainChartError: a failed script download is not fixable by editing the code", () => {
  assert.equal(explainChartError("Could not load a script: x").fixable, false);
});
