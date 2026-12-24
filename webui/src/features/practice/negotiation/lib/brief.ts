/**
 * Who may see what. Each side of a negotiation has private information, so the brief is filtered
 * before it goes into a model prompt: the opponent never reads the trainee's goal or walk-away, and
 * the coach never reads the opponent's hidden goal or limits.
 */
import type { NegotiationScenario } from "../types";

export function opponentBrief(scenario: NegotiationScenario): Partial<NegotiationScenario> {
  const visible: Partial<NegotiationScenario> = { ...scenario };
  delete visible.your_goal;
  delete visible.your_constraints;
  delete visible.your_walk_away;
  return visible;
}

export function coachBrief(scenario: NegotiationScenario): Partial<NegotiationScenario> {
  const visible: Partial<NegotiationScenario> = { ...scenario };
  delete visible.opponent_goal;
  delete visible.opponent_constraints;
  return visible;
}
