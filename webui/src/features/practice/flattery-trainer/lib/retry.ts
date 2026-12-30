// src/features/practice/flattery-trainer/lib/retry.ts
/** The line a retry starts with: the coach's stronger line, cut to what the chat accepts. Client-safe. */
import { MAX_MESSAGE } from "./schemas";

export function suggestedLine(report: { better_line: string }): string {
  return report.better_line.trim().slice(0, MAX_MESSAGE);
}
