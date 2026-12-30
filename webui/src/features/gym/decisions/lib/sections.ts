/** Grouping and calibration for the decision journal. Pure: no I/O, no clock (today is passed in). */
import { isReady, type Decision, type Outcome } from "./decisions";

/** Sureness at or above this counts as "very sure" in the calibration summary. */
export const HIGH_SURE = 90;
/** Calibration is shown only once this many decisions have been checked. */
export const CALIBRATION_MIN = 3;

export interface DecisionSections {
  /** Check date reached and not yet checked, earliest date first. */
  ready: Decision[];
  /** Check date still in the future, earliest first. */
  waiting: Decision[];
  /** Already checked, most recently checked first. */
  checked: Decision[];
}

export function groupDecisions(list: Decision[], today: string): DecisionSections {
  const byFollowUp = (a: Decision, b: Decision) => a.followUp.localeCompare(b.followUp);
  const ready = list.filter((d) => isReady(d, today)).sort(byFollowUp);
  const waiting = list.filter((d) => d.result === null && !isReady(d, today)).sort(byFollowUp);
  const checked = list
    .filter((d) => d.result !== null)
    .sort((a, b) => (b.result?.at ?? "").localeCompare(a.result?.at ?? ""));
  return { ready, waiting, checked };
}

export interface Calibration {
  checked: number;
  outcomes: Record<Outcome, number>;
  /** Decisions written at HIGH_SURE or more, and how many went as expected. */
  high: { total: number; asExpected: number };
}

export function calibration(list: Decision[]): Calibration {
  const outcomes: Record<Outcome, number> = { yes: 0, partly: 0, no: 0 };
  const high = { total: 0, asExpected: 0 };
  let checked = 0;
  for (const d of list) {
    if (!d.result) continue;
    checked += 1;
    outcomes[d.result.outcome] += 1;
    if (d.sure >= HIGH_SURE) {
      high.total += 1;
      if (d.result.outcome === "yes") high.asExpected += 1;
    }
  }
  return { checked, outcomes, high };
}
