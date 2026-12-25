/** A month in the life of an invented person. Pure: the choices go in, code does every sum. */

export interface Choice {
  label: string;
  /** Money leaving the current account. Negative means money coming in. */
  cost?: number;
  /** Moved from the current account to savings. */
  save?: number;
  /** Paid off the card. */
  repay?: number;
  note: string;
}

export interface Turn {
  title: string;
  story: string;
  choices: Choice[];
}

export const START = { pay: 2000, bills: 1300, savings: 100, card: 400 };
/** Charged on the card balance at the end of the invented month. */
export const CARD_MONTHLY_PERCENT = 2;

export const TURNS: readonly Turn[] = [
  {
    title: "Pay day",
    story: "Asha is paid 2,000 (the payslip says 2,450 before 450 of tax and deductions). Rent and bills of 1,300 go out today. There is 700 left.",
    choices: [
      { label: "Put 100 into savings now", save: 100, note: "Saving first means the month is planned around what is left." },
      { label: "Pay 150 off the card", repay: 150, note: "Less card balance means less interest." },
      { label: "Keep it all for spending and see", note: "Nothing is wrong yet, but money with no job is easy to spend." },
    ],
  },
  {
    title: "Week 1: food",
    story: "The cupboards are empty.",
    choices: [
      { label: "Plan meals and shop once: 160", cost: 160, note: "A list usually costs less than many small trips." },
      { label: "Takeaways most nights: 300", cost: 300, note: "Convenient, and nearly twice the price this month." },
    ],
  },
  {
    title: "Week 2: a message",
    story: "“Turn 200 into 2,000 in a month, guaranteed. Only today.”",
    choices: [
      { label: "Ignore it and report it", note: "A promise of high return with little or no risk, and pressure to act now, are scam signs." },
      { label: "Send 200", cost: 200, note: "The money is gone. It was a scam: guaranteed high returns and a deadline are the warning signs." },
    ],
  },
  {
    title: "Week 3: a surprise",
    story: "The phone Asha needs for work breaks.",
    choices: [
      { label: "Repair it: 90", cost: 90, note: "The cheaper fix did the job." },
      { label: "New phone: 600", cost: 600, note: "A large unplanned cost. Waiting a day before buying often changes the choice." },
    ],
  },
  {
    title: "Week 4: a night out",
    story: "Friends invite Asha out.",
    choices: [
      { label: "Go, with a 60 limit", cost: 60, note: "A planned treat belongs in a budget." },
      { label: "Go with no limit: 180", cost: 180, note: "Without a limit the cost is decided by the evening." },
      { label: "Invite them round instead: 25", cost: 25, note: "Same people, much less money." },
    ],
  },
];

/** Where Asha stands after the choices made so far. A shortfall goes on the card. */
export function playMonth(picks: readonly number[]) {
  let cash = START.pay - START.bills;
  let { savings, card } = START;
  const notes: string[] = [];
  picks.slice(0, TURNS.length).forEach((pick, index) => {
    const choice = TURNS[index]?.choices[pick];
    if (!choice) return;
    const save = choice.save ?? 0;
    const repay = choice.repay ?? 0;
    cash -= (choice.cost ?? 0) + save + repay;
    savings += save;
    card -= repay;
    notes.push(choice.note);
  });
  const borrowed = Math.max(0, -cash);
  card += borrowed;
  cash = Math.max(0, cash);
  const done = picks.length >= TURNS.length;
  const interest = done ? Math.round(card * CARD_MONTHLY_PERCENT) / 100 : 0;
  return { cash, savings, card: card + interest, borrowed, interest, notes, done };
}
