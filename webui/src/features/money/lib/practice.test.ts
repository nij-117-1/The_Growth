import assert from "node:assert/strict";
import { test } from "node:test";
import { playMonth, START, TURNS } from "./practice";

const ALL_FIRST = TURNS.map(() => 0);

test("start figures: 700 after rent and bills, 100 saved, 400 on the card", () => {
  assert.equal(START.pay - START.bills, 700);
  const empty = playMonth([]);
  assert.deepEqual(
    { cash: empty.cash, savings: empty.savings, card: empty.card, borrowed: empty.borrowed, done: empty.done, interest: empty.interest, notes: empty.notes },
    { cash: 700, savings: 100, card: 400, borrowed: 0, done: false, interest: 0, notes: [] },
  );
});

test("each step moves the money it should", () => {
  const cases: [string, number[], { cash: number; savings: number; card: number }][] = [
    ["save 100 on pay day", [0], { cash: 600, savings: 200, card: 400 }],
    ["repay 150 off the card on pay day", [1], { cash: 550, savings: 100, card: 250 }],
    ["keep it all on pay day", [2], { cash: 700, savings: 100, card: 400 }],
    ["shop once for food, 160", [2, 0], { cash: 540, savings: 100, card: 400 }],
    ["takeaways most nights, 300", [2, 1], { cash: 400, savings: 100, card: 400 }],
  ];
  for (const [name, picks, want] of cases) {
    const got = playMonth(picks);
    assert.deepEqual({ cash: got.cash, savings: got.savings, card: got.card }, want, name);
  }
});

test("a finished careful month keeps 200 saved, borrows nothing and adds 2% card interest", () => {
  const careful = playMonth(ALL_FIRST);
  assert.equal(careful.done, true);
  assert.equal(careful.cash, 290);
  assert.equal(careful.savings, 200);
  assert.equal(careful.borrowed, 0);
  assert.equal(careful.interest, 8);
  assert.equal(careful.card, 408);
  assert.equal(careful.notes.length, TURNS.length);
});

test("interest is only charged once the month is finished", () => {
  const unfinished = playMonth(ALL_FIRST.slice(0, -1));
  assert.equal(unfinished.done, false);
  assert.equal(unfinished.interest, 0);
  assert.equal(unfinished.card, 400);
});

test("a shortfall goes on the card and is charged interest at the end", () => {
  // Keep it all, takeaways, send the 200, new phone, no-limit night out.
  const spent = playMonth([2, 1, 1, 1, 1]);
  assert.equal(spent.cash, 0, "cash never goes below zero");
  assert.equal(spent.borrowed, 580);
  assert.equal(spent.card, 980 + 19.6);
  assert.equal(spent.interest, 19.6);
});

test("a bigger shortfall, with the card repayment still counted", () => {
  // Repay 150 of the card, then takeaways (300), the scam (200), the new phone (600), and the 25 invite.
  // 700 - 150 - 300 - 200 - 600 - 25 = -575, so 575 goes on the card.
  const deep = playMonth([1, 1, 1, 1, 2]);
  assert.equal(deep.cash, 0);
  assert.equal(deep.savings, 100);
  assert.equal(deep.borrowed, 575);
  // Card: 400 - 150 repaid + 575 borrowed = 825; interest 2% = 16.5.
  assert.equal(deep.interest, 16.5);
  assert.equal(deep.card, 841.5);
});

test("notes come back in the order the choices were made", () => {
  const picks = [1, 0, 0, 1, 2];
  const { notes } = playMonth(picks);
  assert.deepEqual(
    notes,
    picks.map((pick, index) => TURNS[index].choices[pick].note),
  );
});

test("an out-of-range pick is skipped and adds no money movement", () => {
  for (const bad of [-1, 3, 99]) {
    const got = playMonth([bad]);
    assert.equal(got.cash, 700, `pick ${bad}`);
    assert.equal(got.card, 400, `pick ${bad}`);
    assert.deepEqual(got.notes, [], `pick ${bad}`);
  }
});

test("picks beyond the last step are ignored", () => {
  const exact = playMonth(ALL_FIRST);
  const extra = playMonth([...ALL_FIRST, 1, 1]);
  assert.deepEqual(
    { cash: extra.cash, savings: extra.savings, card: extra.card, interest: extra.interest, done: extra.done, notes: extra.notes.length },
    { cash: exact.cash, savings: exact.savings, card: exact.card, interest: exact.interest, done: exact.done, notes: exact.notes.length },
  );
});

test("every combination of choices keeps the invariants", () => {
  const combos: number[][] = [[]];
  for (const turn of TURNS) {
    const next: number[][] = [];
    for (const combo of combos) {
      turn.choices.forEach((_, index) => next.push([...combo, index]));
    }
    combos.splice(0, combos.length, ...next);
  }
  assert.equal(combos.length, 72);
  for (const picks of combos) {
    const got = playMonth(picks);
    const label = picks.join(",");
    assert.ok(got.cash >= 0, `cash ${label}`);
    assert.ok(got.borrowed >= 0, `borrowed ${label}`);
    assert.ok(got.card >= 0, `card ${label}`);
    assert.ok(got.savings >= START.savings, `savings ${label}`);
    if (got.borrowed > 0) assert.equal(got.cash, 0, `cash when borrowing ${label}`);
    if (!got.done) assert.equal(got.interest, 0, `interest ${label}`);
  }
});
