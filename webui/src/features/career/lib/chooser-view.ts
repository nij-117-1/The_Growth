/** Pure helpers for the Choose a skill screen: the ideas on show and why each one is there. Nothing here is saved. */

import { INTERESTS, rankOptions, type Interest, type Option } from "./chooser";

export const IDEAS_SHOWN = 3;

/** Three ideas for the answers, minus any the person has set aside with "Not this one", best fit first. */
export function pickIdeas(interests: readonly Interest[], hours: number, canSpend: boolean, skipped: readonly string[] = []): Option[] {
  return rankOptions(interests, hours, canSpend)
    .filter((option) => !skipped.includes(option.name))
    .slice(0, IDEAS_SHOWN);
}

/** Plain-language reasons this idea is shown for these answers. Same answers, same reasons. */
export function reasonsFor(option: Option, interests: readonly Interest[], hours: number, canSpend: boolean): string[] {
  const reasons: string[] = [];
  if (interests.includes(option.interest)) reasons.push(`You picked ${INTERESTS[option.interest]}`);
  reasons.push(option.hours <= hours ? `Fits your ${hours} hours a week` : `Needs about ${option.hours} hours a week`);
  if (option.costs) reasons.push(canSpend ? "Some materials, which you said are fine" : "Some materials");
  else reasons.push("No materials needed");
  return reasons;
}
