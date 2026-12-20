// src/features/learning/what-to-do-now/lib/normalise.ts
/** Turns raw model output into typed values so the screen never reads an unchecked field. */
import type { NextAction, WhatToDoNowDraft, WhatToDoNowFormValues, WhatToDoNowResult } from "../types";
import { EXTRA_INFO_MAX, GOALS_MAX, SITUATION_MAX } from "./validate";

/** Plain readers for model output: any value becomes a usable object, array, or string. */
function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function listOf<T>(value: T[] | undefined | null): T[] {
  return Array.isArray(value) ? value : [];
}

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function toNextAction(raw: unknown): NextAction {
  const item = asRecord(raw);
  const minutes = typeof item.minutes === "number" && Number.isFinite(item.minutes) ? Math.round(item.minutes) : null;
  return {
    action: textOf(item.action),
    goal: textOf(item.goal),
    reason: textOf(item.reason),
    minutes,
    done: item.done === true,
  };
}

function toFormValues(raw: unknown): WhatToDoNowFormValues {
  const form = asRecord(raw);
  return {
    goals: textOf(form.goals).slice(0, GOALS_MAX),
    dateTime: textOf(form.dateTime),
    situation: textOf(form.situation).slice(0, SITUATION_MAX),
    extraInfo: textOf(form.extraInfo).slice(0, EXTRA_INFO_MAX),
  };
}

export function toWhatToDoNowResult(raw: unknown): WhatToDoNowResult {
  const record = asRecord(raw);
  const generatedAt = textOf(record.generatedAt);
  const hasBasis = typeof record.basis === "object" && record.basis !== null && !Array.isArray(record.basis);
  return {
    timeContext: textOf(record.timeContext),
    doNow: listOf(record.doNow as unknown[]).map(toNextAction).filter((item) => item.action.trim() !== ""),
    avoid: listOf(record.avoid as unknown[]).map(textOf).filter((item) => item.trim() !== ""),
    nextCheckpoint: textOf(record.nextCheckpoint),
    ...(generatedAt ? { generatedAt } : {}),
    ...(hasBasis ? { basis: toFormValues(record.basis) } : {}),
  };
}

export function toWhatToDoNowDraft(raw: unknown): WhatToDoNowDraft {
  const record = asRecord(raw);
  const hasResult = typeof record.result === "object" && record.result !== null;
  const masterSubjectId = textOf(record.masterSubjectId);
  return {
    form: toFormValues(record.form),
    result: hasResult ? toWhatToDoNowResult(record.result) : null,
    ...(masterSubjectId ? { masterSubjectId } : {}),
  };
}
