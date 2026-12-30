import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_ROWS, MAX_SERIES, buildChartCode, describeChart, parseChartData } from "./draw";

function parsed(text: string) {
  const result = parseChartData(text);
  assert.equal(result.ok, true, result.ok ? "" : result.error);
  return result.ok ? result.data : null;
}

test("parseChartData: a table with headings gives one series per column", () => {
  const data = parsed("Week, Visitors, Sign-ups\n1, 420, 31\n2, 510, 40\n3, 480, 52");
  assert.deepEqual(data?.labels, ["1", "2", "3"]);
  assert.deepEqual(
    data?.series.map((series) => [series.name, series.values]),
    [
      ["Visitors", [420, 510, 480]],
      ["Sign-ups", [31, 40, 52]],
    ]
  );
});

test("parseChartData: a single line of label and number pairs", () => {
  const data = parsed("Rent 1200, Food 450, Travel 180, Savings 600");
  assert.deepEqual(data?.labels, ["Rent", "Food", "Travel", "Savings"]);
  assert.deepEqual(data?.series, [{ name: "Value", values: [1200, 450, 180, 600] }]);
});

test("parseChartData: one label and number per line, with a currency sign and a percent", () => {
  const data = parsed("Jan 12\nFeb $19\nMar 3%");
  assert.deepEqual(data?.labels, ["Jan", "Feb", "Mar"]);
  assert.deepEqual(data?.series[0].values, [12, 19, 3]);
});

test("parseChartData: a table without headings is read as rows of numbers", () => {
  const data = parsed("Jan, 12\nFeb, 19");
  assert.deepEqual(data?.labels, ["Jan", "Feb"]);
  assert.deepEqual(data?.series, [{ name: "Value", values: [12, 19] }]);
});

test("parseChartData: tab separated tables work, and a trailing comma is not a column", () => {
  const data = parsed("Month\tSales\nJan\t12\nFeb\t19\n");
  assert.deepEqual(data?.series, [{ name: "Sales", values: [12, 19] }]);
  const trailing = parsed("Month, Sales,\nJan, 12,\nFeb, 19,");
  assert.deepEqual(trailing?.series, [{ name: "Sales", values: [12, 19] }]);
});

test("parseChartData: empty input asks for numbers", () => {
  const result = parseChartData("  \n \n");
  assert.deepEqual(result, { ok: false, error: "Paste some numbers first." });
});

test("parseChartData: a row with text where a number belongs names the row and the cell", () => {
  const result = parseChartData("Month, Sales\nJan, 12\nFeb, lots");
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, 'Row 3 ("Feb"): "lots" is not a number.');
});

test("parseChartData: a row with a missing number is reported", () => {
  const result = parseChartData("Month, Sales, Returns\nJan, 12, 1\nFeb, 19");
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, 'Row 3 ("Feb") has 1 after the label, expected 2.');
});

test("parseChartData: a pair line without a number is reported", () => {
  const result = parseChartData("Rent 1200\nFood");
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, '"Food" needs a number at the end, such as "Jan 12".');
});

test("parseChartData: a heading with no rows under it is reported", () => {
  const result = parseChartData("Month, Sales");
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, "Add at least one row of numbers under the headings.");
});

test("parseChartData: limits on rows and series", () => {
  const rows = Array.from({ length: MAX_ROWS + 1 }, (_, index) => `Row ${index}, ${index}`).join("\n");
  const tooMany = parseChartData(`Label${", A".repeat(1)}\n${rows}`);
  assert.equal(tooMany.ok, false);

  const wide = `Label, ${Array.from({ length: MAX_SERIES + 1 }, (_, i) => `S${i}`).join(", ")}\nA, ${Array.from({ length: MAX_SERIES + 1 }, () => "1").join(", ")}`;
  const tooWide = parseChartData(wide);
  assert.equal(tooWide.ok, false);
  if (!tooWide.ok) assert.equal(tooWide.error, `Keep it to ${MAX_SERIES} series (columns after the label).`);
});

test("buildChartCode: a bar chart with the data and no Chart.js loader", () => {
  const data = parsed("Month, Sales\nJan, 12\nFeb, 19");
  if (!data) return;
  const code = buildChartCode("bar", data);
  assert.match(code, /<canvas id="chart">/);
  assert.match(code, /new Chart\(document\.getElementById\("chart"\), \{"type":"bar"/);
  assert.match(code, /"data":\[12,19\]/);
  assert.doesNotMatch(code, /<script src=/);
});

test("buildChartCode: text in labels cannot close the script element", () => {
  const data = parsed("Note, Count\n</script><b>x, 1");
  if (!data) return;
  const code = buildChartCode("line", data);
  assert.equal(code.match(/<\/script>/g)?.length, 1);
  assert.match(code, /\\u003c\/script>/);
});

test("buildChartCode: a doughnut uses the first series only and shows the legend", () => {
  const data = parsed("Item, A, B\nx, 1, 2\ny, 3, 4");
  if (!data) return;
  const code = buildChartCode("doughnut", data);
  assert.match(code, /"type":"doughnut"/);
  assert.equal(code.includes('"label":"B"'), false);
  assert.match(code, /"legend":\{"display":true\}/);
});

test("describeChart: says what was drawn and that no AI was used", () => {
  const data = parsed("Month, Sales\nJan, 12\nFeb, 19\nMar, 3");
  if (!data) return;
  assert.equal(describeChart("bar", data), "A bar chart with 3 rows from 1 series (Sales). Check the labels and numbers against your data.");
});
