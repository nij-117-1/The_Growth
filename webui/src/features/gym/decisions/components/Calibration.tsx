/** How the sureness written down matched what happened. Shown only once enough decisions are checked. */
import { HIGH_SURE, CALIBRATION_MIN, type Calibration as Stats } from "../lib/sections";

export function Calibration({ stats }: { stats: Stats }) {
  if (stats.checked < CALIBRATION_MIN) return null;
  const { outcomes, high } = stats;
  return (
    <section aria-label="How your guesses turned out" className="space-y-2 rounded-xl border bg-card p-4 text-sm">
      <h2 className="font-semibold">How your guesses turned out</h2>
      <p>
        Of {stats.checked} checked: {outcomes.yes} as expected, {outcomes.partly} partly, {outcomes.no} not as expected.
      </p>
      {high.total > 0 && (
        <p>
          When you were {HIGH_SURE}% or more sure: {high.asExpected} of {high.total} as expected.
        </p>
      )}
      <p className="text-xs text-muted-foreground">Small numbers. Use this to notice patterns, not to judge yourself.</p>
    </section>
  );
}
