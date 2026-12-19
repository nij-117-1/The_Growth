// src/features/learning/memory-helper/lib/plan.ts
/**
 * Pure helper for the retention plan (no React, so it can be unit tested).
 */

/** Turns each numbered or bulleted plan line into a "### Step N" heading, so every step becomes a card. */
export function planAsSteps(plan: string): string {
  let step = 0;
  return plan
    .split("\n")
    .map((line) => {
      const match = /^\s*(?:\d+[.)]|[-*])\s+(.*)$/.exec(line);
      if (!match) return line;
      step += 1;
      return `### Step ${step}\n\n${match[1]}`;
    })
    .join("\n");
}
