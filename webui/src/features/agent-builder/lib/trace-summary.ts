// src/features/agent-builder/lib/trace-summary.ts
/**
 * Pure helpers that turn one trace's spans into a plain-language headline and the
 * first failed step, so the trace page can say what happened before the span tree.
 */
import { formatDuration, type TraceSpan } from "./trace-view";

export interface FailedStep {
  name: string;
  message: string;
}

export interface TraceSummary {
  /** One sentence, for example "Finished in 2.10 s with 3 model calls and 1 failed step." */
  headline: string;
  failedSteps: number;
  /** The earliest failed span, or null when nothing failed. */
  firstFailure: FailedStep | null;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function isModelCall(span: TraceSpan): boolean {
  return typeof span.llm?.model === "string";
}

function isFailed(span: TraceSpan): boolean {
  return span.status.code === "ERROR";
}

export function firstFailure(spans: TraceSpan[]): FailedStep | null {
  const first = spans
    .filter(isFailed)
    .sort((a, b) => a.start_time_ns - b.start_time_ns)[0];
  if (!first) return null;
  return {
    name: first.name,
    message: first.status.message.trim() || "No error message was recorded.",
  };
}

export function summarizeTrace(spans: TraceSpan[], durationMs: number): TraceSummary {
  const failedSteps = spans.filter(isFailed).length;
  const modelCalls = spans.filter(isModelCall).length;

  if (spans.length === 0) {
    return { headline: "No steps were recorded for this trace.", failedSteps: 0, firstFailure: null };
  }

  const calls = modelCalls > 0 ? `with ${plural(modelCalls, "model call")}` : "with no model calls";
  const outcome = failedSteps > 0 ? `${plural(failedSteps, "failed step")}` : "no failed steps";
  return {
    headline: `Finished in ${formatDuration(durationMs)} ${calls}, ${outcome}.`,
    failedSteps,
    firstFailure: firstFailure(spans),
  };
}
