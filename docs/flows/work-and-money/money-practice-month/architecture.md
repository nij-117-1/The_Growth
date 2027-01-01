# Money Practice Month: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/money/practice/page.tsx`. Checks the sign-in, then renders the practice component with the page header and the money tab bar as its header.
- **Money area layout**: `webui/src/app/(authenticated)/money/layout.tsx`. Wraps the page in the area shell so the sidebar shows the Work and money category.
- **Practice component (client)**: `webui/src/features/money/components/PracticeMonth.tsx`. Holds the picks, draws the balances, the step, the choices, the statement, the end screen and the save state.
- **Money tab bar**: `webui/src/features/money/components/PracticeTabs.tsx`. Links to the other money pages; the list is copied from the budget shell and must be kept in step with it.
- **Month rules (pure)**: `webui/src/features/money/lib/practice.ts`. Holds the starting figures, the five steps and their choices, and the functions that work out balances, the statement, price labels and the biggest spend.
- **Shared money text**: `webui/src/features/money/lib/topics.ts` (`MONEY_NOTE`, the general-information notice).
- **Server action**: `finishPracticeAction` in `webui/src/features/money/actions.ts`. Checks that all five choices are present and valid, then records the activity.
- **Activity log**: `webui/src/features/activity-log/lib/store.ts` (`recordActivity`). Tags the entry with the active master subject.
- **Shared pieces**: `webui/src/features/common/components/feature-page` (page frame with the side statement), `webui/src/features/common/components/states` (empty, loading and error blocks), `webui/src/features/common/components/page-header`, and the navigation title helper `SetPageTitle`.

## Server and browser split

- The server only checks the sign-in and draws the page.
- The whole month runs in the browser. Choices, balances and the statement are worked out locally with the pure rules, so the screen updates at once and needs no round trip.
- The server is called once, at the end of the month. It checks the five picks against the step list, so a changed or forged choice is refused.
- Why it matters: the sums are shown from the same rules on both sides of the boundary, and only a finished month is sent.

## Request flow

```
Browser → /money/practice (server page) → validateIdentity → rendered page
Browser → each pick → playMonth / statement (browser only, no request)
Browser → fifth pick → finishPracticeAction(picks) → validateIdentity → checks the five picks
        → recordActivity (key money-practice:{day}) → "Saved to today's activity log."
```

## Connections to other apps

- [My budget](../../personal/budget/README.md) and [Money calculators](../../personal/money-calculators/README.md): link targets from the end screen and the tab bar.
- [Get known](../get-known/README.md): not linked from here.
- The Path map: the same money file (`webui/src/features/money/actions.ts`) holds `addMoneyPathAction`, which adds a "Look after my money" path. This page does not call it.
- Activity log: the only write. The activity log is a shared store used by many apps.

## AI and external calls

- None. No model is called and no external request is made.
- The page says it is general information ("General information, not financial, tax or legal advice. AI can be wrong. Rules differ by country, so check your country's official source.") although no AI is used. The notice is kept as shared money text.
- **eu-compliance-review**: not needed. No personal data is entered.
