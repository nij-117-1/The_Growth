/** Eight yes or no questions that point to a first ladder. No amounts, nothing is saved. */
export interface CheckQuestion {
  text: string;
  /** The ladder to start with when the answer is no. Earlier questions win. */
  ladder: LadderStep;
}

/** A first step, and the existing money page where the person can act on it. */
export interface LadderStep {
  id: string;
  title: string;
  /** One sentence on why this step comes first. Plain, no advice on products. */
  why: string;
  place: { href: string; label: string };
}

const budgeting: LadderStep = {
  id: "money-budgeting",
  title: "Know where your money goes",
  why: "Once you can see what comes in and goes out, every other step gets easier.",
  place: { href: "/personal/budget", label: "Open My budget" },
};
const saving: LadderStep = {
  id: "money-saving",
  title: "Save for surprises",
  why: "A small cushion means a surprise bill does not turn into debt.",
  place: { href: "/personal/budget", label: "Open My budget" },
};
const debt: LadderStep = {
  id: "money-debt",
  title: "Get out of costly debt",
  why: "Debt that grows each month costs you more the longer it stays.",
  place: { href: "/personal/calculators", label: "Open Calculators" },
};
const tax: LadderStep = {
  id: "money-pay-tax",
  title: "Understand your pay and tax",
  why: "Knowing what is taken from your pay, and why, stops nasty surprises.",
  place: { href: "/money/practice", label: "Open Practice month" },
};
const investing: LadderStep = {
  id: "money-investing",
  title: "Start investing carefully",
  why: "You already cover the basics, so you can start small and learn as you go.",
  place: { href: "/personal/calculators", label: "Open Calculators" },
};

export const QUESTIONS: readonly CheckQuestion[] = [
  { text: "I know roughly what I spent last month", ladder: budgeting },
  { text: "My money usually lasts until the next pay day", ladder: budgeting },
  { text: "I pay every bill and debt minimum on time", ladder: debt },
  { text: "I have no card or loan debt that grows from month to month", ladder: debt },
  { text: "I could pay a surprise bill without borrowing", ladder: saving },
  { text: "I can explain each line on my payslip", ladder: tax },
  { text: "I know whether I must file a tax return, and by when", ladder: tax },
  { text: "I know the difference between saving and investing", ladder: investing },
];

/** `answers[i]` true means yes. Unanswered counts as not yes. */
export const startLadder = (answers: readonly boolean[]): LadderStep =>
  QUESTIONS.find((_, index) => answers[index] !== true)?.ladder ?? investing;

export type StepState =
  | { done: false; index: number }
  | { done: true; index: number | null; ladder: LadderStep };

/**
 * Walks the questions in order and stops at the first one still to answer, or at the first "no".
 * `answers[i]` is true for yes, false for no or not sure, undefined when not asked yet.
 * `index` is the question whose "no" decided the ladder, or null when every answer was yes.
 */
export const walkCheck = (answers: readonly (boolean | undefined)[]): StepState => {
  for (let index = 0; index < QUESTIONS.length; index++) {
    const answer = answers[index];
    if (answer === undefined) return { done: false, index };
    if (answer === false) return { done: true, index, ladder: QUESTIONS[index].ladder };
  }
  return { done: true, index: null, ladder: investing };
};
