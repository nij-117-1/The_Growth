/** Money wording shared by the money pages and the path map. Client-safe. */
export const MONEY_NOTE =
  "General information, not financial, tax or legal advice. AI can be wrong. Rules differ by country, so check your country's official source.";

/** True for a goal about the person's own money. A career such as "become a tax adviser" is not one. */
export const isMoneyGoal = (goal: string): boolean =>
  /\b(money|budget(ing)?|debts?|savings?|invest(ing|ments?)?|tax(es)?|pay ?day|emergency fund)\b/i.test(goal) &&
  !/^\s*(i want to |i'd like to )?(become|be|work|train|qualify)\b/i.test(goal);
