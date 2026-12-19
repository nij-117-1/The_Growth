// src/features/learning/memory-helper/lib/plan.ts
/**
 * Retention plan helpers (pure: no React, no server code, so they can be unit tested).
 * The plan is a list of review steps. Older saved sets stored it as one text block,
 * which `legacyPlanToSteps` converts when it is read.
 */

export interface RetentionStep {
  /** When to review, for example "Day 1" or "Week 2". */
  when: string;
  /** What to do at that review, in one or two sentences. */
  task: string;
}

const LIST_LINE = /^\s*(?:\d+[.)]|[-*])\s+(.*)$/;
const LABEL_PREFIX = /^(?:day|week|month|hour|today|tomorrow|after|review|step)\b[^:]{0,20}:\s*(.*)$/i;

function stripMarkup(text: string): string {
  return text.replace(/\*\*|__|`/g, "").trim();
}

/**
 * Returns the plan as steps whatever shape it was stored in. Results kept in the
 * browser (or saved sets) from before the list format still hold one text block.
 */
export function toRetentionSteps(value: unknown): RetentionStep[] {
  if (Array.isArray(value)) return value as RetentionStep[];
  if (typeof value === "string") return legacyPlanToSteps(value);
  return [];
}

/** Converts a legacy plain-text plan into steps. Lines without a time label get "Step N". */
export function legacyPlanToSteps(plan: string): RetentionStep[] {
  const steps: RetentionStep[] = [];
  for (const raw of plan.split("\n")) {
    const item = LIST_LINE.exec(raw);
    if (item) {
      const text = stripMarkup(item[1]);
      const match = LABEL_PREFIX.exec(text);
      if (match) {
        const when = text.slice(0, text.length - match[1].length).replace(/[:\s]+$/, "").trim();
        steps.push({ when, task: match[1].trim() });
      } else {
        steps.push({ when: `Step ${steps.length + 1}`, task: text });
      }
      continue;
    }
    const line = stripMarkup(raw);
    const last = steps[steps.length - 1];
    if (line && last) last.task = `${last.task} ${line}`.trim();
  }
  return steps;
}
