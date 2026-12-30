/** Money sums, done in code and never by AI. Pure and client-safe. Real lenders and banks may round differently. */

const round = (value: number) => Math.round(value * 100) / 100;

/** Interest added monthly, a payment made at the end of each month. `feePercent` is taken off the yearly rate. */
export function growth(start: number, monthly: number, ratePercent: number, years: number, feePercent = 0) {
  const rate = (ratePercent - feePercent) / 1200;
  const months = Math.round(years * 12);
  let total = start;
  for (let month = 0; month < months; month++) total = total * (1 + rate) + monthly;
  return { total: round(total), paidIn: round(start + monthly * months) };
}

export function loan(amount: number, ratePercent: number, months: number) {
  const rate = ratePercent / 1200;
  const payment = rate === 0 ? amount / months : (amount * rate) / (1 - (1 + rate) ** -months);
  return { monthly: round(payment), total: round(payment * months), interest: round(payment * months - amount) };
}

export interface Debt {
  name: string;
  balance: number;
  ratePercent: number;
  minimum: number;
}

export type PayoffMethod = "rate" | "balance";

export const MAX_PAYOFF_MONTHS = 600;

/**
 * Pays every minimum, then puts the extra (and the minimums of cleared debts) on one debt at a time:
 * the highest rate ("rate") or the smallest balance ("balance"). Null when the debts never clear.
 */
export function payoff(debts: readonly Debt[], extra: number, method: PayoffMethod) {
  const open = debts
    .filter((debt) => debt.balance > 0)
    .map((debt) => ({ ...debt }))
    .sort((a, b) => (method === "rate" ? b.ratePercent - a.ratePercent : a.balance - b.balance));
  const budget = open.reduce((sum, debt) => sum + debt.minimum, 0) + extra;
  const order: { name: string; month: number }[] = [];
  let interest = 0;
  for (let month = 1; month <= MAX_PAYOFF_MONTHS; month++) {
    let left = budget;
    const live = open.filter((debt) => debt.balance > 0);
    for (const debt of live) {
      const added = debt.balance * (debt.ratePercent / 1200);
      interest += added;
      debt.balance += added;
      const paid = Math.min(debt.minimum, debt.balance, left);
      debt.balance -= paid;
      left -= paid;
    }
    for (const debt of live) {
      const paid = Math.min(debt.balance, left);
      debt.balance -= paid;
      left -= paid;
    }
    for (const debt of live) {
      if (debt.balance < 0.005) {
        debt.balance = 0;
        order.push({ name: debt.name, month });
      }
    }
    if (open.every((debt) => debt.balance === 0)) return { months: month, interest: round(interest), order };
  }
  return null;
}

/** Interest saved by the highest-rate order over the smallest-balance order. Negative when the other order is cheaper. Null when either never clears. */
export function orderSaving(rate: { interest: number } | null, balance: { interest: number } | null): number | null {
  return rate && balance ? round(balance.interest - rate.interest) : null;
}

/** Growth above what was paid in. Negative when fees take more than the growth. */
export function growthGap(result: { total: number; paidIn: number }): number {
  return round(result.total - result.paidIn);
}
