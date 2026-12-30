/** Pure view helpers for the Hard conversation screen: order, counts and the example plan. Nothing here is saved by itself. */
import { isDue, type Plan, type PlanInput } from "./model";

/** Waiting for an answer first, then open plans, then talks already had. Keeps the saved order within each group. */
export function orderPlans(list: readonly Plan[], today: string): Plan[] {
  const group = (plan: Plan) => (isDue(plan, today) ? 0 : plan.doneDay === null ? 1 : 2);
  return [...list].sort((a, b) => group(a) - group(b));
}

export function planCounts(list: readonly Plan[], today: string) {
  const waiting = list.filter((plan) => isDue(plan, today)).length;
  const talked = list.filter((plan) => plan.doneDay !== null).length;
  return { total: list.length, waiting, talked, planned: list.length - talked };
}

/** A worked example that fills the empty form. The person still has to press Save. */
export function examplePlan(followUpDay: string): PlanInput {
  return {
    about: "My flatmate and the shared bills",
    calm: "Nervous. I will breathe out slowly and not start late at night.",
    them: "Tired after shifts. Wants to feel they are not being blamed.",
    say: "When the bills stay unpaid I feel stuck. Can we agree a time to check them?",
    agree: "A shared sheet for two weeks. If it gets heated, I will ask to stop and come back tomorrow.",
    followUpDay,
  };
}
