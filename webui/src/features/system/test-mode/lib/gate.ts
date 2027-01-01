/**
 * When a test may start on a subskill. Pure. Rule (GAME_RULES.md, "Test mode"): after a test under
 * 70%, the next test on that subskill opens after one finished practice on it.
 */
import { GOOD_PERCENT, type Attempt } from "../../subskills/lib/stage";

export interface TestGate {
  allowed: boolean;
  /** Shown to the person when not allowed. */
  reason?: string;
}

/** `history` is oldest first, as stored on the subskill. */
export function testGate(history: readonly Attempt[]): TestGate {
  let lastTestAt = -1;
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].mode === "test") {
      lastTestAt = i;
      break;
    }
  }
  if (lastTestAt < 0) return { allowed: true };
  const lastTest = history[lastTestAt];
  if (lastTest.percent >= GOOD_PERCENT) return { allowed: true };
  const practiceSince = history.slice(lastTestAt + 1).some((a) => a.mode === "practice");
  if (practiceSince) return { allowed: true };
  return {
    allowed: false,
    reason: `Your last test here was ${lastTest.percent}%. Do one practice on this subskill first, then take the test.`,
  };
}
