// src/features/agent-builder/lib/trace-summary.test.ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { firstFailure, summarizeTrace } from "./trace-summary";
import type { TraceSpan } from "./trace-view";

function span(overrides: Partial<TraceSpan> & { name: string }): TraceSpan {
  return {
    trace_id: "t1",
    span_id: overrides.name,
    parent_span_id: "root",
    type: "span",
    start_time: "2026-12-30T10:00:00.000Z",
    end_time: "2026-12-30T10:00:01.000Z",
    start_time_ns: 0,
    end_time_ns: 0,
    duration_ms: 10,
    status: { code: "OK", message: "" },
    llm: null,
    attributes: {},
    events: [],
    resource: {},
    scope: { name: "", version: "" },
    ...overrides,
  };
}

const modelCall = (name: string, start: number) =>
  span({ name, start_time_ns: start, llm: { provider: "openai", model: "gpt", input_tokens: 1, output_tokens: 1 } });

describe("summarizeTrace", () => {
  it("reports no steps when the trace has no spans", () => {
    const summary = summarizeTrace([], 0);
    assert.equal(summary.headline, "No steps were recorded for this trace.");
    assert.equal(summary.failedSteps, 0);
    assert.equal(summary.firstFailure, null);
  });

  it("says no failed steps when nothing failed", () => {
    const summary = summarizeTrace([modelCall("a", 1), modelCall("b", 2)], 2100);
    assert.equal(summary.headline, "Finished in 2.10 s with 2 model calls, no failed steps.");
    assert.equal(summary.failedSteps, 0);
    assert.equal(summary.firstFailure, null);
  });

  it("uses singular wording for one model call and one failed step", () => {
    const failing = span({ name: "tool", status: { code: "ERROR", message: "Timeout" }, start_time_ns: 5 });
    const summary = summarizeTrace([modelCall("a", 1), failing], 800);
    assert.equal(summary.headline, "Finished in 800 ms with 1 model call, 1 failed step.");
    assert.equal(summary.failedSteps, 1);
  });

  it("says there were no model calls when none were recorded", () => {
    const summary = summarizeTrace([span({ name: "step", start_time_ns: 1 })], 40);
    assert.equal(summary.headline, "Finished in 40 ms with no model calls, no failed steps.");
  });
});

describe("firstFailure", () => {
  it("returns null when no span has an ERROR status", () => {
    assert.equal(firstFailure([span({ name: "ok" })]), null);
  });

  it("picks the earliest failed span, not the first in the array", () => {
    const later = span({ name: "later", status: { code: "ERROR", message: "B" }, start_time_ns: 900 });
    const earlier = span({ name: "earlier", status: { code: "ERROR", message: "A" }, start_time_ns: 100 });
    assert.deepEqual(firstFailure([later, earlier]), { name: "earlier", message: "A" });
  });

  it("gives a fallback message when the failed span has none", () => {
    const failing = span({ name: "tool", status: { code: "ERROR", message: "  " } });
    assert.deepEqual(firstFailure([failing]), { name: "tool", message: "No error message was recorded." });
  });
});
