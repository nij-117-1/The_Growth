/** Skills to try for one week. No pay or demand claims: those differ by place, so the page links to official sources. */

export const INTERESTS = {
  computers: "Computers",
  people: "People",
  words: "Words and ideas",
  hands: "Making or fixing things",
} as const;
export type Interest = keyof typeof INTERESTS;

export interface Option {
  name: string;
  interest: Interest;
  /** Roughly the least weekly time worth giving a trial. */
  hours: number;
  /** True when a first trial needs tools or materials that may cost money. */
  costs: boolean;
  trial: string;
}

export const OPTIONS: readonly Option[] = [
  { name: "Web pages", interest: "computers", hours: 5, costs: false, trial: "Make a one-page site about a hobby and show it to two people." },
  { name: "Spreadsheets and data", interest: "computers", hours: 3, costs: false, trial: "Turn a messy list into a clean table with totals and one chart." },
  { name: "Computer support", interest: "computers", hours: 3, costs: false, trial: "Help someone fix a real computer or phone problem and write the steps down." },
  { name: "Customer service", interest: "people", hours: 3, costs: false, trial: "Volunteer one shift helping the public and note three questions people asked." },
  { name: "Selling", interest: "people", hours: 3, costs: false, trial: "Sell one unwanted item: write the listing, answer questions, agree a price." },
  { name: "Teaching or tutoring", interest: "people", hours: 3, costs: false, trial: "Teach someone one thing in 30 minutes and ask what was unclear." },
  { name: "Writing for businesses", interest: "words", hours: 3, costs: false, trial: "Rewrite a confusing notice or web page and ask a reader which is clearer." },
  { name: "Translating", interest: "words", hours: 3, costs: false, trial: "Translate one page and have a fluent speaker check it." },
  { name: "Organising and admin", interest: "words", hours: 3, costs: false, trial: "Plan one small event: list, dates, messages and a budget." },
  { name: "Cooking", interest: "hands", hours: 5, costs: true, trial: "Cook one meal for four on a fixed budget and time it." },
  { name: "Sewing and repair", interest: "hands", hours: 3, costs: true, trial: "Repair two items of clothing and ask if the owner would wear them." },
  { name: "Gardening and grounds work", interest: "hands", hours: 3, costs: false, trial: "Tidy one patch for someone and take before and after photos." },
];

/** Every option that can be offered, best fit first: the chosen interest, then what fits the time and money. */
export function rankOptions(interests: readonly Interest[], hours: number, canSpend: boolean): Option[] {
  const fits = (option: Option) => (option.hours <= hours ? 2 : 0) + (canSpend || !option.costs ? 2 : 0) + (interests.includes(option.interest) ? 5 : 0);
  return [...OPTIONS].filter((option) => canSpend || !option.costs).sort((a, b) => fits(b) - fits(a));
}

/** Three to try: the chosen interest first, then what fits the time and money. */
export function choose(interests: readonly Interest[], hours: number, canSpend: boolean): Option[] {
  return rankOptions(interests, hours, canSpend).slice(0, 3);
}
