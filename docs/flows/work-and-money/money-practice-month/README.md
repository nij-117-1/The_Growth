# Money Practice Month

## Summary

Money Practice Month is the app at `/money/practice`. It lets a person live one invented month, step by step. An invented person, Asha, is paid, pays her bills and then meets five everyday choices (food, a scam message, a broken phone, a night out). Each choice has a money effect shown before it is picked. The app does all the sums, shows a month statement with one line per choice, and ends with the balances and the biggest spend. It is general practice, not financial advice. A finished month is written once a day to the activity log.

Terms used in this doc:

- **To spend**: the money left in the current account after bills and choices. Never below zero.
- **Savings**: money moved into savings. It starts at 100.
- **Card debt**: money owed on the card. It starts at 400. Money that runs short goes onto the card. A 2 percent charge is added at the end of the month.
- **Step**: one of five decisions in the month.
- **Month statement**: the list of choices made so far, each with the change and the money left to spend.
- **Biggest spend**: the single largest cost among the choices made.

## Where it is reached

- Navigation board: Work and money category, "Learn" group, as "Money Practice Month" (`webui/src/features/navigation/lib/app-categories.ts`, line 121).
- URLs:
  - `/money/practice`: the only page of this app.
- Money tab bar (`PracticeTabs`): "Start" (`/personal/money-first-step`), "Practice month" (this app), "Calculators" (`/personal/calculators`), "My budget" (`/personal/budget`).
- Redirects from old addresses: none found for `/money/practice`. `/money` goes to `/personal/money-first-step` (`webui/next.config.ts`, line 175), which is a different app.

## Sub-apps, tabs, and modes

None inside this app. Its "modes" are the five steps of the month and the end-of-month screen. The money tabs around it are separate apps with their own docs, except "Start", "Calculators" and "My budget", which are links only.

## Access

- The page calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). A signed-out visitor is sent to `/login`.
- The month is not stored per person. The only saved result is an activity entry, owned by the signed-in account.
- The sidebar for this page comes from the Work and money category (`webui/src/app/(authenticated)/money/layout.tsx` uses the area shell).

## Exits and outcomes

- "Play again" starts a new invented month.
- "Build this into My budget" links to `/personal/budget` (see the budget app).
- "Undo last choice" goes back one step.
- At the end, a saved month writes an activity entry for today ("Saved to today's activity log.").
- Each money tab is a link to another app.

## Open questions

- The month is not kept after a reload. Choices are held in the page's memory until the month ends and is saved (`PracticeMonth.tsx` uses local state only). Confirmed by reading; not run.
- A finished month is recorded under a key for the day. A second month finished on the same day replaces the first entry and does not add a second one. Confirmed by reading `webui/src/features/activity-log/lib/entries.ts` (`addEntries`).
- The numbers and stories are fixed in code (`webui/src/features/money/lib/practice.ts`). Any change there changes every user's month.
- Layout at phone widths was not run.

## Index

- [Architecture](architecture.md): parts, the server and browser split, connections, no AI.
- [Flow](flow.md): the five steps, the end screen, and the page specification.
- [Design](design.md): layout, patterns, colour roles, interaction rules, exceptions.
- [Data](data.md): the one activity entry and the fixed month.
- [Requirements](requirements.md): numbered requirements with status and acceptance checks.
- Shared architecture: [webui architecture](../../../webui/architecture.md).
