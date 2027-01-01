# Counter & Countdown: requirements

Status key: **Built** (code does it), **Partial** (some of it), **Not built**, **Unknown** (not confirmed by reading).

## Functional

- **COUNTER-AND-COUNTDOWN-FR-01: Add a counter.** Built.
  - Acceptance: with a name and a whole-number target from 1 to 100000, "Add counter" creates a card. An invalid target shows "Target must be a whole number from 1 to 100000."
  - Source: `features/tools/counters/components/CounterTool.tsx`, `lib/counters.ts` (`parseTarget`).
- **COUNTER-AND-COUNTDOWN-FR-02: Change the count.** Built.
  - Acceptance: +1 and −1 change the count by one; the count never drops below 0. Reset sets 0 and shows an "Undo" toast that restores the old count.
  - Source: `CounterCard.tsx`, `CounterTool.tsx`, `lib/counters.ts` (`adjustCount`).
- **COUNTER-AND-COUNTDOWN-FR-03: Periods and streaks.** Built.
  - Acceptance: a daily, weekly or monthly counter starts a new count in each new period. A met period adds to the streak text ("N days in a row" and similar).
  - Source: `lib/periods.ts` (`settleCounter`, `streakOf`), `CounterCard.tsx`.
- **COUNTER-AND-COUNTDOWN-FR-04: Edit keeps history.** Built.
  - Acceptance: changing name or target leaves the count and streak unchanged.
  - Source: `CounterEditDialog.tsx`, `hooks/useCounterStore.ts` (`editCounter`).
- **COUNTER-AND-COUNTDOWN-FR-05: Delete asks first.** Built.
  - Acceptance: delete opens "Delete {name}?" and removes the item only after "Delete" is pressed.
  - Source: `CounterCard.tsx`, `CountdownCard.tsx`.
- **COUNTER-AND-COUNTDOWN-FR-06: Countdowns.** Built.
  - Acceptance: a countdown of 1 second to 99 h 59 min 59 s can be started, paused, resumed and reset. A finished one shows "Time is up".
  - Source: `CountdownTool.tsx`, `CountdownCard.tsx`, `lib/timer.ts` (`durationFromParts`, `startTimer`, `pauseTimer`, `syncTimer`).
- **COUNTER-AND-COUNTDOWN-FR-07: Timers survive a reload.** Built.
  - Acceptance: a running timer's end time is stored and the remaining time is correct after reload.
  - Source: `lib/counters.ts` (`normalizeTimers`), `lib/timer.ts`.
- **COUNTER-AND-COUNTDOWN-FR-08: Finished countdowns alert app-wide.** Partial.
  - Acceptance: a finished countdown shows the toast "Time is up: {name}" and a browser notification while any tab of the app is open. With every tab closed, the app reports a countdown that ended within the last 12 hours when the person next opens it.
  - Source: `features/tools/reminders/hooks/useReminderScheduler.ts` (`COUNTDOWN_LOOKBACK_MS`). The 12-hour window is confirmed in code. The alert was not run in a browser, and the browser notification and sound depend on permissions. Partial because the app must be open or reopened.
- **COUNTER-AND-COUNTDOWN-FR-09: Limits.** Built.
  - Acceptance: at 50 counters or 50 countdowns the add button is disabled with "Limit of 50 reached".
  - Source: `CounterTool.tsx`, `CountdownTool.tsx`, `lib/counters.ts` (`MAX_ITEMS`).
- **COUNTER-AND-COUNTDOWN-FR-10: Quick starts.** Built.
  - Acceptance: quick starts show only when their name is not already used (case and spaces ignored).
  - Source: `lib/quick-starts.ts` (`unusedQuickStarts`).

## Non-functional

- **COUNTER-AND-COUNTDOWN-NFR-01: Accessibility.** Built.
  - Acceptance: every icon button has an `aria-label`; countdown clocks are `role="timer"`; progress uses `role="progressbar"`; errors use `role="alert"`; status text is polite.
  - Source: `CounterCard.tsx`, `CountdownCard.tsx`, `CounterTool.tsx`.
- **COUNTER-AND-COUNTDOWN-NFR-02: Reduced motion.** Built.
  - Acceptance: progress transitions are off when `prefers-reduced-motion` is set.
  - Source: `CounterCard.tsx`, `CountdownCard.tsx` (`motion-reduce:transition-none`).
- **COUNTER-AND-COUNTDOWN-NFR-03: Saves do not overwrite newer changes.** Built.
  - Acceptance: saves run one after another and each sends the latest data.
  - Source: `hooks/useCounterStore.ts` (the `queue` ref).
- **COUNTER-AND-COUNTDOWN-NFR-04: Data stays with the owner.** Built.
  - Acceptance: the save action takes the owner from the session and writes only that person's file.
  - Source: `actions.ts`, `webui/src/features/user-data/lib/user-data-store.ts`.
- **COUNTER-AND-COUNTDOWN-NFR-05: Language.** Built (English only).
  - Acceptance: all on-screen text is English. No translation layer was found in these files.
  - Source: the component files listed in `flow.md`.

## Open questions

- Whether the account export includes the counters file (not traced).
- Browser sound and notifications were not run.
