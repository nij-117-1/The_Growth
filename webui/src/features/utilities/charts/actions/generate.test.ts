import { test } from "node:test";
import assert from "node:assert/strict";
import { ChartsFormSchema, ChartsActionInputSchema } from "../types";
import { generateChartAction } from "./generate";

const VALID = {
  data_input: "Month,Sales\nJan,10\nFeb,12",
  chart_type: "bar" as const,
  custom_instructions: "Bar chart of monthly sales, blue bars",
  previous_code: "",
};

test("happy-path form: valid values pass the form schema", () => {
  assert.equal(ChartsFormSchema.safeParse(VALID).success, true);
});

test("form: previous_code defaults to an empty string when omitted", () => {
  const { previous_code: _omit, ...withoutPrevious } = VALID;
  const parsed = ChartsFormSchema.parse(withoutPrevious);
  assert.equal(parsed.previous_code, "");
});

test("form: whitespace around the fields is trimmed", () => {
  const parsed = ChartsFormSchema.parse({ ...VALID, data_input: "  1,2,3  ", custom_instructions: "  line  " });
  assert.equal(parsed.data_input, "1,2,3");
  assert.equal(parsed.custom_instructions, "line");
});

const INVALID_FORM_CASES: Array<[string, Partial<typeof VALID>, string]> = [
  ["empty data", { data_input: "" }, "Data input is required"],
  ["whitespace-only data", { data_input: "   \n " }, "Data input is required"],
  ["empty instructions", { custom_instructions: "" }, "Instructions are required"],
  ["whitespace-only instructions", { custom_instructions: "   " }, "Instructions are required"],
  ["data over 20,000 characters", { data_input: "x".repeat(20001) }, "Keep the data under 20,000 characters"],
  ["instructions over 2,000 characters", { custom_instructions: "x".repeat(2001) }, "Keep the instructions under 2,000 characters"],
  ["previous code over 60,000 characters", { previous_code: "x".repeat(60001) }, "The chart code is too long to send. Start a new chart."],
];

for (const [label, override, message] of INVALID_FORM_CASES) {
  test(`form rejects ${label}`, () => {
    const result = ChartsFormSchema.safeParse({ ...VALID, ...override });
    assert.equal(result.success, false);
    assert.equal(result.success ? "" : result.error.issues[0]?.message, message);
  });
}

test("form: data at exactly the limit is accepted", () => {
  assert.equal(ChartsFormSchema.safeParse({ ...VALID, data_input: "x".repeat(20000) }).success, true);
});

test("action input: render_error is optional, and capped at 2,000 characters", () => {
  assert.equal(ChartsActionInputSchema.safeParse(VALID).success, true);
  assert.equal(ChartsActionInputSchema.safeParse({ ...VALID, render_error: "x".repeat(2001) }).success, false);
});

test("action: invalid input returns an error value and never reaches the model", async () => {
  const result = await generateChartAction({ ...VALID, data_input: "" });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, "Data input is required");
});

test("action: missing fields are reported as a result, not thrown", async () => {
  const result = await generateChartAction({} as never);
  assert.equal(result.ok, false);
});
