# Money
Status: proposed merge G32
Address: /personal/money-first-step

## Purpose
A person opens it to find their first money step, practise without real money, and keep a simple budget.

## What is inside
Tabs. The page opens on Start. Today these are a link row (`MoneyShell`, `PracticeTabs`).

- Start: `/personal/money-first-step`. Yes or no questions, one at a time, ending in a first step. Answers are not saved. Can add a money path.
- Practice month: `/money/practice`. An invented month in five choices, three balances and a statement. No AI. "Undo last choice" and "Play again".
- My budget: `/personal/budget`. One month on one sheet, names and amounts only, with saved months and delete.
- Calculators: `/personal/calculators`. Money calculators. Nothing is saved to the log.

## Design
Tabs page (`ToolTabsHub`) in the calm variant (`../changes/DESIGN.md` section 3). The money note stays under the content.

```
Phone                   Desktop
┌ Money ───────────┐    ┌ Money ─────────────────────────┐
│ [Start][Practice]│    │ [Start][Practice][Calc][Budget]│
│ Question 2 of 8  │    │ Question 2 of 8                │
│ text             │    │ text                           │
│ [Yes][No][Unsure]│    │ [Yes] [No] [Not sure]          │
│ Make it a goal   │    │ Make it a goal                 │
└──────────────────┘    └────────────────────────────────┘
```

- Practice month: balances above the choice on a phone, statement beside the choice on desktop.
- Main button: the answer buttons, then the button of the first step.
- Empty: the first question with an example. An empty budget sheet is ready to type in.
- Loading: "Adding" on the path button. Typed lines stay on screen.
- Error: "That could not be saved..." or "Your budget could not be loaded. Nothing was changed." with reload.
- Done: "Saved." No Finish panel, XP, quest words or congratulations.

## Flow
1. Answer questions until the first "no" or "not sure", or all are done.
2. Read the first step and why.
3. Open it: My budget, Calculators or Practice month.
4. Optionally add a money path. Next step offered: the path map, or "Build this into My budget" after practice.

## Connections
- Comes from: the menu. The Tools area links here (suggested, not decided).
- Goes to: its own tabs. No answers are passed in the address.
- Goes to: `/path/map` (goals.md). "Add a money path" writes a path "Look after my money" and keeps the current one active.
- Reads: saved budget months, paths.
- Writes log: `money-budget:<month>` when the sheet has lines, removed when emptied or deleted. `money-practice:<day>`, once a day. Both `scored: false`.
- The Start check logs nothing. No learning notes. Money pages send no time beat.

## Skill and modes
None. Money is not skill practice here. No skill switch, subskill, Practice/Test or hints.

## If the merge is rejected
Four pages keep their addresses and stay joined by the two link rows. Keep both lists in step. The unscored rule and calm look still apply.

## Build
- `../STEPS.md`: S02 (budget unscored), S13 (calm style), W08 (calm attribute, merge).
- Guide: `../changes/personal.md` (money sections) and `../changes/work-money.md`, `/money/practice`.

## Done when
- All four are reachable from here, by tab, direct address and old address.
- The links inside the Start check point to the right tabs.
- No money entry gives XP. Older days keep theirs.
- A second practice month the same day adds nothing.
- Saved budgets open unchanged.

## Discussion points
- Practice month XP. Proposal: 0, because money gives no XP (suggested, not decided). Other: score it as a game-like exercise (today 20).
- Home address. Proposal: `/personal/money-first-step`, as the merge map says. Other: a shorter `/money`.
- Calm look on Practice month. Proposal: yes, it is a money page. Other: keep it like a training app.
- Start check answers. Proposal: stay unsaved. Other: remember the step.

## Decisions
