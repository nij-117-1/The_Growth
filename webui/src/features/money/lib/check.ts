/** Eight yes or no questions that point to a first ladder. No amounts, nothing is saved. */
export interface CheckQuestion {
  text: string;
  /** The ladder to start with when the answer is no. Earlier questions win. */
  ladder: { id: string; title: string };
}

const budgeting = { id: "money-budgeting", title: "Know where your money goes" };
const saving = { id: "money-saving", title: "Save for surprises" };
const debt = { id: "money-debt", title: "Get out of costly debt" };
const tax = { id: "money-pay-tax", title: "Understand your pay and tax" };
const investing = { id: "money-investing", title: "Start investing carefully" };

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

/** `answers[i]` true means yes. */
export const startLadder = (answers: readonly boolean[]) =>
  QUESTIONS.find((_, index) => answers[index] !== true)?.ladder ?? investing;
